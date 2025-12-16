// src/types.ts

// Interface para o Veículo (Baseado no Lab 6 IContact) [cite: 461]
export interface IVeiculo {
    _id?: string; // O NeDB usa _id (string) e não id (number)
    marca: string;
    modelo: string;
    ano: number;
    matricula: string;
    km_atuais: number;
    imagem_url: string; // Extra 1
}

// Interface para a Manutenção (Extra 2)
export interface IManutencao {
    _id?: string;
    veiculo_id: string; // Referência ao ID do veículo
    data_servico: string;
    tipo: string;
    custo: number;
    descricao: string;
}