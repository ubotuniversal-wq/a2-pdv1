import { useState, useCallback } from 'react';

/**
 * Hook para busca automática de endereço pelo CEP via ViaCEP.
 *
 * Uso:
 *   const { buscandoCep, buscarCep } = useCep((endereco) => {
 *     setForm(f => ({ ...f, ...endereco }));
 *   });
 *
 * O callback recebe: { endereco, bairro, cidade, estado }
 * Os campos mapeam para os nomes mais comuns usados nos formulários.
 */
const useCep = (onSuccess) => {
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [cepErro, setCepErro] = useState('');

  const buscarCep = useCallback(async (cepRaw) => {
    const cep = cepRaw.replace(/\D/g, '');
    if (cep.length !== 8) { setCepErro(''); return; }

    setBuscandoCep(true);
    setCepErro('');
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await r.json();

      if (data.erro) {
        setCepErro('CEP não encontrado');
        return;
      }

      onSuccess({
        endereco:  data.logradouro || '',
        bairro:    data.bairro     || '',
        cidade:    data.localidade || '',
        estado:    data.uf         || '',
      });
      setCepErro('');
    } catch {
      setCepErro('Erro ao buscar CEP');
    } finally {
      setBuscandoCep(false);
    }
  }, [onSuccess]);

  return { buscandoCep, cepErro, buscarCep };
};

export default useCep;
