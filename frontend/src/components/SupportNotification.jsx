import { X } from 'lucide-react';
import { useState } from 'react';

const SupportNotification = () => {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const handleContact = () => {
    const message = encodeURIComponent('Olá quero comprar o acesso da plataforma A2 Tech! 😁👋');
    const whatsappUrl = `https://wa.me/5584987049879?text=${message}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="fixed bottom-4 right-4 bg-yellow-100 border-l-4 border-yellow-500 p-4 rounded-lg shadow-lg max-w-md z-50 animate-bounce">
      <div className="flex items-start">
        <div className="flex-1">
          <p className="text-sm font-medium text-yellow-800">
            Sua conta está pendente de pagamento
          </p>
          <button
            onClick={handleContact}
            className="mt-2 text-sm font-semibold text-yellow-700 hover:text-yellow-900 underline"
          >
            Entre em contato com o suporte
          </button>
        </div>
        <button
          onClick={() => setVisible(false)}
          className="ml-4 text-yellow-500 hover:text-yellow-700"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default SupportNotification;


