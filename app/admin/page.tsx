'use client';
import {DateInput} from '@/components/DateInput';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DollarSign,
  ShoppingCart,
  Users,
  TrendingUp,
  Clock,
  XCircle,
} from 'lucide-react';
import axios from 'axios';
import { api } from '@/services/api';
import { mapClient, mapProduct, mapSale, unwrapList } from '@/services/mappers';
import type { Client, Product, Sale } from '@/types';

const money = (value: number) =>
  `R$ ${value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function getLocalDateString(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export default function DashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [datesInitialized, setDatesInitialized] = useState(false);

  const [receipts,setReceipts]=useState<{date:string;count:number;revenue:number}[]>([]);
  useEffect(()=>{if(!startDate||!endDate||startDate>endDate)return;let active=true;setReceipts([]);api.get("/dashboard/summary",{params:{start:startDate,end:endDate}}).then(({data})=>{if(active)setReceipts(data.receipts.map((r:{date:string;count:number;revenue:number})=>({...r,revenue:r.revenue/100})));}).catch(()=>{if(active)setError("Não foi possível carregar os recebimentos.");});return()=>{active=false};},[startDate,endDate]);
  // Define o período inicial somente no navegador.
  useEffect(() => {
    const hoje = new Date();
    const primeiroDia = new Date(
      hoje.getFullYear(),
      hoje.getMonth(),
      1
    );

    setStartDate(getLocalDateString(primeiroDia));
    setEndDate(getLocalDateString(hoje));
    setDatesInitialized(true);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [productResponse, clientResponse, saleResponse] =
        await Promise.all([
          api.get('/products?'),
          api.get('/clients?'),
          api.get('/sales?'),
        ]);

      setProducts(unwrapList(productResponse.data).map(mapProduct));
      setClients(unwrapList(clientResponse.data).map(mapClient));
      setSales(unwrapList(saleResponse.data).map(mapSale));
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
              'Não foi possível carregar o dashboard.'
          : 'Não foi possível carregar o dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredSales = useMemo(
    () =>
      sales.filter((sale) => {
        if (sale.date === '—' || !startDate || !endDate) {
          return false;
        }

        const [day, month, year] = sale.date.split('-');
        const date = `${year}-${month}-${day}`;

        return date >= startDate && date <= endDate;
      }),
    [sales, startDate, endDate]
  );

  const paidSales = filteredSales.filter(
    (sale) => sale.status === 'pago'
  );

  const revenue = receipts.reduce((sum,r)=>sum+r.revenue,0);

  const pendingSales = filteredSales.filter(
    (sale) => sale.status === 'pendente pagamento'
  ).length;

  const canceledSales = filteredSales.filter(
    (sale) => sale.status === 'cancelado'
  ).length;

  const average = paidSales.length ? paidSales.reduce((sum,s)=>sum+s.total,0)/paidSales.length : 0;

  const topProducts = useMemo(() => {
    const quantities = new Map<string, number>();

    for (const sale of filteredSales) {
      if (sale.status === 'cancelado') continue;

      for (const item of sale.items) {
        quantities.set(
          item.name,
          (quantities.get(item.name) || 0) + item.quantity
        );
      }
    }

    return [...quantities.entries()]
      .map(([name, qty]) => ({ name, qty }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);
  }, [filteredSales]);

  // Agrupa os recebimentos da API por dia no período selecionado.
  const salesHistory = useMemo(() => {
    if (!startDate || !endDate || startDate > endDate) return [];

    const totals = new Map(receipts.map(({date,count,revenue}) => [date, {count,revenue}]));

    const result: { date: string; count: number; revenue: number }[] = [];
    const cursor = new Date(`${startDate}T12:00:00`);
    const last = new Date(`${endDate}T12:00:00`);
    if (Number.isNaN(cursor.getTime()) || Number.isNaN(last.getTime())) return [];

    // Evita gerar milhares de barras em intervalos excessivamente longos.
    for (let i = 0; cursor <= last && i < 3660; i++) {
      const date = getLocalDateString(cursor);
      const entry = totals.get(date) ?? { count: 0, revenue: 0 };
      result.push({ date, ...entry });
      cursor.setDate(cursor.getDate() + 1);
    }
    return result;
  }, [receipts, startDate, endDate]);

  const maxDailyRevenue = Math.max(1, ...salesHistory.map(day => day.revenue));

  const maxQty = Math.max(
    1,
    ...topProducts.map((product) => product.qty)
  );

  const maxStock = Math.max(
    1,
    ...products.map((product) => product.stock)
  );

  const stats = [
    {
      label: 'Faturamento',
      value: money(revenue),
      change: 'Recebimentos no período',
      icon: DollarSign,
    },
    {
      label: 'Vendas pagas',
      value: String(paidSales.length),
      change: 'Vendas confirmadas',
      icon: ShoppingCart,
    },
    {
      label: 'Clientes cadastrados',
      value: String(clients.length),
      change: 'Base de clientes',
      icon: Users,
    },
    {
      label: 'Ticket médio',
      value: money(average),
      change: 'Por venda paga',
      icon: TrendingUp,
    },
    {
      label: 'Vendas pendentes',
      value: String(pendingSales),
      change: 'Aguardando pagamento',
      icon: Clock,
    },
    {
      label: 'Cancelamentos',
      value: String(canceledSales),
      change: 'Vendas canceladas no período',
      icon: XCircle,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8">
      <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">
            Seu negócio, em perspectiva
          </h1>
          <p className="text-gray-500 text-sm">
            Indicadores calculados com os dados da API.
          </p>
        </div>

        <div className="flex gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              Data de início
            </label>
            <DateInput
              
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
              className="border border-black/10 rounded-md px-3 py-2 text-sm bg-white"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">
              Data de fim
            </label>
            <DateInput
              
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
              className="border border-black/10 rounded-md px-3 py-2 text-sm bg-white"
            />
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-red-50 text-red-700 rounded-lg p-3 mb-4 text-sm"
        >
          {error}
        </div>
      )}

      {loading && (
        <p className="text-sm text-gray-500 mb-4">
          Atualizando indicadores...
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-white border border-black/10 rounded-lg p-5"
          >
            <div className="flex justify-between items-start mb-3">
              <span className="text-sm text-gray-500">
                {stat.label}
              </span>
              <stat.icon size={16} className="text-blue-500" />
            </div>
            <p className="text-2xl font-bold mb-1">{stat.value}</p>
            <p className="text-xs text-gray-500">{stat.change}</p>
          </div>
        ))}
      </div>

      <section className="bg-white border border-black/10 rounded-lg p-6 mb-6">
        <h2 className="font-semibold mb-1">Histórico de recebimentos no período</h2>
        <p className="text-xs text-gray-500 mb-5">
          Recebimentos diários de vendas à vista, parcelas e pagamentos parciais, pela data de pagamento
        </p>
        {salesHistory.length ? (
          <div className="overflow-x-auto">
            <div
              className="flex items-end gap-2 h-56 border-b border-gray-200 pb-1"
              style={{ minWidth: `${Math.max(560, salesHistory.length * 30)}px` }}
              role="img"
              aria-label="Gráfico de recebimentos diários"
            >
              {salesHistory.map(day => (
                <div key={day.date} className="flex-1 min-w-5 h-full flex flex-col justify-end items-center group">
                  <div className="text-[10px] text-gray-500 mb-1 opacity-0 group-hover:opacity-100 whitespace-nowrap">
                    {money(day.revenue)}
                  </div>
                  <div
                    className="w-full max-w-9 rounded-t bg-blue-300 hover:bg-blue-500 transition-colors"
                    style={{ height: `${day.revenue > 0 ? Math.max(3, (day.revenue / maxDailyRevenue) * 90) : 0}%` }}
                    title={`${day.date.split('-').reverse().join('-')}: ${money(day.revenue)} · ${day.count} pagamento(s)`}
                  />
                  <span className="text-[10px] text-gray-500 mt-2 whitespace-nowrap">
                    {day.date.split('-').reverse().join('-')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500">Selecione um período válido para visualizar o histórico.</p>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white border border-black/10 rounded-lg p-6">
          <h2 className="font-semibold mb-1">Produtos cadastrados</h2>
          <p className="text-xs text-gray-500 mb-4">
            Distribuição do estoque atual
          </p>

          <div className="space-y-3">
            {products.slice(0, 8).map((product) => (
              <div key={product.id}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium">{product.name}</span>
                  <span className="text-gray-500">
                    {product.stock} unidades
                  </span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-300 rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        (product.stock / maxStock) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ))}

            {!products.length && (
              <p className="text-sm text-gray-500">
                Nenhum produto cadastrado.
              </p>
            )}
          </div>
        </div>

        <div className="bg-white border border-black/10 rounded-lg p-6">
          <h2 className="font-semibold mb-1">Produtos mais vendidos</h2>
          <p className="text-xs text-gray-500 mb-4">
            Unidades nas vendas não canceladas
          </p>

          <div className="space-y-3">
            {topProducts.map((product) => (
              <div key={product.name}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium">{product.name}</span>
                  <span className="text-gray-500">{product.qty}</span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-300 rounded-full"
                    style={{
                      width: `${(product.qty / maxQty) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}

            {!topProducts.length && (
              <p className="text-sm text-gray-500">
                Ainda não há vendas no período.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-black/10 rounded-lg p-6">
        <h2 className="font-semibold mb-1">Últimas vendas</h2>
        <p className="text-xs text-gray-500 mb-4">
          Movimentações recentes do negócio
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[600px]">
            <thead className="text-gray-500 font-medium border-b border-black/10">
              <tr>
                <th className="py-3">Cliente</th>
                <th className="py-3">Produtos</th>
                <th className="py-3">Valor</th>
                <th className="py-3">Data</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {[...filteredSales]
                .reverse()
                .slice(0, 8)
                .map((sale) => (
                  <tr key={sale.id}>
                    <td className="py-3 font-medium">
                      {sale.clientName}
                    </td>
                    <td className="py-3">
                      {sale.items.map((item) => item.name).join(', ') || '—'}
                    </td>
                    <td className="py-3">{money(sale.total)}</td>
                    <td className="py-3 text-gray-600">{sale.date}</td>
                    <td className="py-3">
                      <span className="text-xs font-medium px-2 py-1 rounded bg-gray-100">
                        {sale.status}
                      </span>
                    </td>
                  </tr>
                ))}

              {!filteredSales.length && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-gray-500"
                  >
                    Nenhuma venda no período selecionado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
