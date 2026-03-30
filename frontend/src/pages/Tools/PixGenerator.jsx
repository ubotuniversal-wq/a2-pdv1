import { useState, useEffect } from 'react';
import { QrCode, Copy, Check, DollarSign, User, FileText } from 'lucide-react';
import { toast } from 'react-toastify';
import { useStore } from '../../context/StoreContext';

const PixGenerator = () => {
  const { storeSettings } = useStore();
  const [formData, setFormData] = useState({
    chavePix: '',
    nomeRecebedor: '',
    cidade: '',
    valor: '',
    descricao: '',
    identificador: ''
  });
  const [qrCodeData, setQrCodeData] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (storeSettings) {
      setFormData(prev => ({
        ...prev,
        nomeRecebedor: storeSettings.nome_loja || '',
        cidade: storeSettings.cidade || '',
        chavePix: storeSettings.chave_pix || ''
      }));
    }
  }, [storeSettings]);

  const formatCRC16 = (payload) => {
    let crc = 0xFFFF;
    for (let i = 0; i < payload.length; i++) {
      crc ^= payload.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        if (crc & 0x8000) {
          crc = (crc << 1) ^ 0x1021;
        } else {
          crc = crc << 1;
        }
      }
    }
    return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
  };

  const formatField = (id, value) => {
    const len = value.length.toString().padStart(2, '0');
    return `${id}${len}${value}`;
  };

  const generatePayload = () => {
    if (!formData.chavePix || !formData.nomeRecebedor || !formData.cidade) {
      toast.error('Preencha os campos obrigatórios: Chave PIX, Nome e Cidade');
      return null;
    }

    let payload = '';

    payload += formatField('00', '01');

    let gui = formatField('00', 'BR.GOV.BCB.PIX');
    gui += formatField('01', formData.chavePix);
    if (formData.descricao) {
      gui += formatField('02', formData.descricao.substring(0, 25));
    }
    payload += formatField('26', gui);

    payload += formatField('52', '0000');

    payload += formatField('53', '986');

    if (formData.valor && parseFloat(formData.valor) > 0) {
      const valorFormatado = parseFloat(formData.valor).toFixed(2);
      payload += formatField('54', valorFormatado);
    }

    payload += formatField('58', 'BR');

    const nomeFormatado = formData.nomeRecebedor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .substring(0, 25)
      .toUpperCase();
    payload += formatField('59', nomeFormatado);

    const cidadeFormatada = formData.cidade
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .substring(0, 15)
      .toUpperCase();
    payload += formatField('60', cidadeFormatada);

    if (formData.identificador) {
      const txId = formData.identificador.substring(0, 25);
      payload += formatField('62', formatField('05', txId));
    } else {
      payload += formatField('62', formatField('05', '***'));
    }

    payload += '6304';

    const crc = formatCRC16(payload);
    payload += crc;

    return payload;
  };

  const handleGenerate = () => {
    const payload = generatePayload();
    if (payload) {
      setQrCodeData(payload);
      toast.success('QR Code PIX gerado com sucesso!');
    }
  };

  const handleCopy = () => {
    if (qrCodeData) {
      navigator.clipboard.writeText(qrCodeData);
      setCopied(true);
      toast.success('Código PIX copiado!');
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const getQrCodeUrl = (data) => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(data)}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Gerador de QR Code PIX</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Gere QR Codes PIX sem gateway de pagamento</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 dark:text-gray-100">
            <FileText className="w-5 h-5" />
            Dados do Recebedor
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Chave PIX *
              </label>
              <input
                type="text"
                value={formData.chavePix}
                onChange={(e) => setFormData({ ...formData, chavePix: e.target.value })}
                className="input-field"
                placeholder="CPF, CNPJ, E-mail, Telefone ou Chave Aleatória"
              />
              <p className="text-xs text-gray-500 mt-1">
                Formatos aceitos: CPF, CNPJ, E-mail, Telefone (+55...) ou Chave Aleatória
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Nome do Recebedor *
              </label>
              <input
                type="text"
                value={formData.nomeRecebedor}
                onChange={(e) => setFormData({ ...formData, nomeRecebedor: e.target.value })}
                className="input-field"
                placeholder="Nome ou Razão Social"
                maxLength={25}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Cidade *
              </label>
              <input
                type="text"
                value={formData.cidade}
                onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                className="input-field"
                placeholder="Cidade"
                maxLength={15}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Valor (R$) - Opcional
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.valor}
                  onChange={(e) => setFormData({ ...formData, valor: e.target.value })}
                  className="input-field pl-10"
                  placeholder="0.00"
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Deixe vazio para permitir valor livre
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Descrição - Opcional
              </label>
              <input
                type="text"
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                className="input-field"
                placeholder="Descrição do pagamento"
                maxLength={25}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Identificador (TXID) - Opcional
              </label>
              <input
                type="text"
                value={formData.identificador}
                onChange={(e) => setFormData({ ...formData, identificador: e.target.value })}
                className="input-field"
                placeholder="ID da transação"
                maxLength={25}
              />
            </div>

            <button
              onClick={handleGenerate}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              <QrCode className="w-5 h-5" />
              Gerar QR Code PIX
            </button>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 dark:text-gray-100">
            <QrCode className="w-5 h-5" />
            QR Code Gerado
          </h2>

          {qrCodeData ? (
            <div className="flex flex-col items-center space-y-4">
              <div className="bg-white p-4 rounded-xl shadow-lg">
                <img
                  src={getQrCodeUrl(qrCodeData)}
                  alt="QR Code PIX"
                  className="w-64 h-64"
                />
              </div>

              <div className="w-full">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Código PIX Copia e Cola
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={qrCodeData}
                    readOnly
                    className="input-field flex-1 text-xs font-mono"
                  />
                  <button
                    onClick={handleCopy}
                    className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                      copied
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200'
                    }`}
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
              </div>

              {formData.valor && (
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg w-full">
                  <p className="text-sm text-green-700 dark:text-green-300">
                    Valor: <span className="font-bold">R$ {parseFloat(formData.valor).toFixed(2)}</span>
                  </p>
                </div>
              )}

              <div className="text-center text-sm text-gray-500 dark:text-gray-400">
                <p>Escaneie o QR Code com o app do seu banco</p>
                <p>ou copie o código para usar no PIX Copia e Cola</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
              <QrCode className="w-24 h-24 mb-4 opacity-30" />
              <p>Preencha os dados e clique em gerar</p>
            </div>
          )}
        </div>
      </div>

      <div className="card bg-blue-50 dark:bg-blue-900/20">
        <h3 className="font-semibold text-blue-800 dark:text-blue-300 mb-2">Informações Importantes</h3>
        <ul className="text-sm text-blue-700 dark:text-blue-400 space-y-1">
          <li>Este gerador cria QR Codes PIX estáticos (sem integração com gateway).</li>
          <li>O pagamento não é confirmado automaticamente - você precisa verificar manualmente.</li>
          <li>Ideal para cobranças simples e presenciais.</li>
          <li>Para receber confirmações automáticas, integre com um gateway de pagamento.</li>
        </ul>
      </div>
    </div>
  );
};

export default PixGenerator;
