import { useState, useEffect } from 'react';
import { DollarSign, Calculator, Clock, CheckCircle, FileText, Printer, Calendar } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const CashClosing = () => {
  const [salesData, setSalesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [openingBalance, setOpeningBalance] = useState('');
  const [closingBalance, setClosingBalance] = useState('');
  const [observations, setObservations] = useState('');
  const [closingHistory, setClosingHistory] = useState([]);
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  useEffect(() => { fetchDayData(); }, [selectedDate]);
  useEffect(() => { fetchHistory(); }, []);

  const fetchDayData = async () => {
    try {
      setLoading(true);
      const salesRes = await api.get('/sales', { params: { date: selectedDate } });
      
      const salesArray = salesRes.data.vendas || salesRes.data || [];
      const todaySales = salesArray.filter(sale => {
        const saleDate = new Date(sale.data_venda).toISOString().split('T')[0];
        return saleDate === selectedDate;
      });

      const normalizePayment = (method) => (method || '').toLowerCase().trim();

      const totalCash = todaySales
        .filter(s => normalizePayment(s.forma_pagamento) === 'dinheiro')
        .reduce((sum, s) => sum + (parseFloat(s.valor_total) || 0), 0);

      const totalCard = todaySales
        .filter(s => ['credito', 'debito', 'cartao', 'cartão'].includes(normalizePayment(s.forma_pagamento)))
        .reduce((sum, s) => sum + (parseFloat(s.valor_total) || 0), 0);

      const totalPix = todaySales
        .filter(s => normalizePayment(s.forma_pagamento) === 'pix')
        .reduce((sum, s) => sum + (parseFloat(s.valor_total) || 0), 0);

      const totalOther = todaySales
        .filter(s => !['dinheiro', 'credito', 'debito', 'cartao', 'cartão', 'pix'].includes(normalizePayment(s.forma_pagamento)))
        .reduce((sum, s) => sum + (parseFloat(s.valor_total) || 0), 0);

      setSalesData({
        totalSales: todaySales.length,
        totalValue: todaySales.reduce((sum, s) => sum + (parseFloat(s.valor_total) || 0), 0),
        byPaymentMethod: {
          dinheiro: totalCash,
          cartao: totalCard,
          pix: totalPix,
          outros: totalOther,
        },
      });
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados do dia');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await api.get('/financial/closing-history');
      setClosingHistory(res.data || []);
    } catch (e) {
      console.error('Erro ao carregar histórico:', e);
    }
  };

  const handleCloseCash = async () => {
    if (!openingBalance || !closingBalance) {
      toast.warning('Informe o saldo inicial e final do caixa');
      return;
    }

    const expectedBalance = parseFloat(openingBalance) + (salesData?.byPaymentMethod?.dinheiro || 0);
    const difference = parseFloat(closingBalance) - expectedBalance;
    const st = Math.abs(difference) < 0.01 ? 'ok' : difference > 0 ? 'sobra' : 'falta';

    const payload = {
      data: selectedDate,
      saldo_abertura: parseFloat(openingBalance),
      saldo_fechamento: parseFloat(closingBalance),
      saldo_esperado: expectedBalance,
      diferenca: difference,
      total_vendas: salesData?.totalValue || 0,
      qtd_vendas: salesData?.totalSales || 0,
      total_dinheiro: salesData?.byPaymentMethod?.dinheiro || 0,
      total_pix: salesData?.byPaymentMethod?.pix || 0,
      total_cartao: salesData?.byPaymentMethod?.cartao || 0,
      total_outros: salesData?.byPaymentMethod?.outros || 0,
      observacoes: observations,
      status: st,
    };

    try {
      await api.post('/financial/closing', payload);
      toast.success('Fechamento de caixa salvo com sucesso!');
      setShowPrintPreview(true);
      fetchHistory();
    } catch(e) {
      toast.error('Erro ao salvar fechamento');
    }
  };

  const printClosing = () => {
    window.print();
  };

  const StatCard = ({ icon: Icon, title, value, color }) => (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-gray-700">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 ${color} rounded-lg flex items-center justify-center`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white">{value}</p>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 print:space-y-2">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Fechamento de Caixa</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Controle diário do caixa da loja</p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-gray-500" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="input w-auto"
          />
        </div>
      </div>

      <div className="print:block hidden text-center mb-4">
        <h1 className="text-2xl font-bold">Fechamento de Caixa</h1>
        <p className="text-gray-600">Data: {new Date(selectedDate).toLocaleDateString('pt-BR')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={FileText}
          title="Total de Vendas"
          value={salesData?.totalSales || 0}
          color="bg-blue-500"
        />
        <StatCard
          icon={DollarSign}
          title="Valor Total"
          value={`R$ ${(salesData?.totalValue || 0).toFixed(2)}`}
          color="bg-green-500"
        />
        <StatCard
          icon={Calculator}
          title="Dinheiro em Caixa"
          value={`R$ ${(salesData?.byPaymentMethod?.dinheiro || 0).toFixed(2)}`}
          color="bg-amber-500"
        />
        <StatCard
          icon={CheckCircle}
          title="Cartão + PIX"
          value={`R$ ${((salesData?.byPaymentMethod?.cartao || 0) + (salesData?.byPaymentMethod?.pix || 0)).toFixed(2)}`}
          color="bg-purple-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Vendas por Forma de Pagamento</h3>
          <div className="space-y-3">
            {Object.entries(salesData?.byPaymentMethod || {}).map(([method, value]) => (
              <div key={method} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <span className="text-gray-700 dark:text-gray-300 capitalize">{method}</span>
                <span className="font-semibold text-gray-900 dark:text-white">R$ {value.toFixed(2)}</span>
              </div>
            ))}
            <div className="flex justify-between items-center p-3 bg-primary-50 dark:bg-primary-900/30 rounded-lg border-2 border-primary-200 dark:border-primary-700">
              <span className="font-semibold text-primary-700 dark:text-primary-300">Total do Dia</span>
              <span className="font-bold text-primary-700 dark:text-primary-300">R$ {(salesData?.totalValue || 0).toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="card print:hidden">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Realizar Fechamento</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Saldo Inicial (Abertura)
              </label>
              <input
                type="number"
                step="0.01"
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                placeholder="0.00"
                className="input-field w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Saldo Final (Contagem)
              </label>
              <input
                type="number"
                step="0.01"
                value={closingBalance}
                onChange={(e) => setClosingBalance(e.target.value)}
                placeholder="0.00"
                className="input-field w-full"
              />
            </div>
            {openingBalance && closingBalance && (
              <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Saldo esperado:</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    R$ {(parseFloat(openingBalance) + (salesData?.byPaymentMethod?.dinheiro || 0)).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm mt-1">
                  <span className="text-gray-600 dark:text-gray-400">Diferença:</span>
                  <span className={`font-semibold ${
                    parseFloat(closingBalance) - (parseFloat(openingBalance) + (salesData?.byPaymentMethod?.dinheiro || 0)) >= 0
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}>
                    R$ {(parseFloat(closingBalance) - (parseFloat(openingBalance) + (salesData?.byPaymentMethod?.dinheiro || 0))).toFixed(2)}
                  </span>
                </div>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Observações
              </label>
              <textarea
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Observações do fechamento..."
                className="input w-full h-20 resize-none"
              />
            </div>
            <div className="flex gap-3">
              <button onClick={handleCloseCash} className="btn btn-primary flex-1 flex items-center justify-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Fechar Caixa
              </button>
              <button onClick={printClosing} className="btn btn-secondary flex items-center gap-2">
                <Printer className="w-4 h-4" />
                Imprimir
              </button>
            </div>
          </div>
        </div>
      </div>

      {closingHistory.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Histórico de Fechamentos</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Data</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Vendas</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Total</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Diferença</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {closingHistory.map((closing, index) => (
                    <tr key={closing.id || index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {new Date((closing.data || closing.date) + 'T12:00:00').toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{closing.qtd_vendas ?? closing.salesCount ?? 0}</td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                        R$ {Number(closing.total_vendas ?? closing.totalSales ?? 0).toFixed(2)}
                      </td>
                      <td className={`px-4 py-3 text-sm font-medium ${
                        Number(closing.diferenca ?? closing.difference ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        R$ {Number(closing.diferenca ?? closing.difference ?? 0).toFixed(2)}
                      </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        closing.status === 'ok'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                          : closing.status === 'sobra'
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                          : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                      }`}>
                        {closing.status === 'ok' ? 'Conferido' : closing.status === 'sobra' ? 'Sobra' : 'Falta'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default CashClosing;
