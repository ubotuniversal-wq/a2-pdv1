import { Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { useTheme } from '../../context/ThemeContext';

ChartJS.register(ArcElement, Tooltip, Legend);

const StockChart = ({ data }) => {
  const { isDark } = useTheme();
  const produtos = data?.produtos || [];

  if (produtos.length === 0) {
    return (
      <div className="h-[300px] flex flex-col items-center justify-center gap-3 text-gray-400">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-12 h-12 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0v10l-8 4-8-4V7m16 0L12 11 4 7" />
        </svg>
        <p className="text-sm font-medium">Nenhum produto em estoque</p>
      </div>
    );
  }

  const chartData = {
    labels: produtos.map(p => p.produto),
    datasets: [
      {
        label: 'Quantidade em Estoque',
        data: produtos.map(p => p.quantidade),
        backgroundColor: [
          'rgba(14, 165, 233, 0.8)',
          'rgba(34, 197, 94, 0.8)',
          'rgba(251, 191, 36, 0.8)',
          'rgba(239, 68, 68, 0.8)',
          'rgba(168, 85, 247, 0.8)',
          'rgba(236, 72, 153, 0.8)',
          'rgba(20, 184, 166, 0.8)',
          'rgba(249, 115, 22, 0.8)',
          'rgba(99, 102, 241, 0.8)',
          'rgba(16, 185, 129, 0.8)',
        ],
        borderColor: isDark ? 'rgba(31,41,55,1)' : '#ffffff',
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          color: isDark ? '#e5e7eb' : '#374151',
          boxWidth: 12,
          padding: 10,
          font: { size: 11 },
        },
      },
      title: {
        display: true,
        text: 'Distribuição de Estoque',
        color: isDark ? '#e5e7eb' : '#374151',
      },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.label}: ${ctx.parsed} unidades`,
        },
      },
    },
  };

  return (
    <div className="h-[300px]">
      <Pie data={chartData} options={options} />
    </div>
  );
};

export default StockChart;
