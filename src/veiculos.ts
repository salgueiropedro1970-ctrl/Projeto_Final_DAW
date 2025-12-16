import Datastore from 'nedb';

export interface IVeiculo {
    _id?: string;
    marca: string;
    modelo: string;
    ano: number;
    km_atuais: number;
    imagem_url: string;
    segmento: string;
    combustivel: string;
    matricula: string;
    ownerId?: string; // Importante para o login
}

export class Veiculos {
    private db: Datastore;

    constructor() {
        this.db = new Datastore({ filename: 'veiculos.db', autoload: true });
    }

    // Listar (Agora aceita um filtro opcional)
    public listar(callback: (dados: IVeiculo[]) => void): void {
        this.db.find({}, (err: any, docs: IVeiculo[]) => {
            if (err) {
                console.error(err);
                callback([]);
            } else {
                callback(docs);
            }
        });
    }

    // Adicionar
    public adicionar(veiculo: IVeiculo, callback: (novo: IVeiculo) => void): void {
        this.db.insert(veiculo, (err: any, newDoc: IVeiculo) => {
            if (err) {
                console.error(err);
            } else {
                callback(newDoc);
            }
        });
    }

    // Remover
    public remover(id: string, callback: (num: number) => void): void {
        this.db.remove({ _id: id }, {}, (err: any, numRemoved: number) => {
            if (err) console.error(err);
            callback(numRemoved);
        });
    }

    // Atualizar
    public atualizar(id: string, novosDados: any, callback: (num: number) => void): void {
        this.db.update({ _id: id }, { $set: novosDados }, {}, (err: any, numReplaced: number) => {
            if (err) console.error(err);
            callback(numReplaced);
        });
    }

    // Listar Manutenções
    public listarManutencoes(idCarro: string, callback: (dados: any[]) => void): void {
        // Nota: Num cenário real terias uma DB separada para manutenções. 
        // Aqui vamos simplificar e assumir que as manutenções estão guardadas noutro ficheiro ou coleção.
        // Para este exemplo funcionar sem criar outro ficheiro DB complexo, vamos simular array vazio se não implementares a DB de manutenções.
        const dbManutencao = new Datastore({ filename: 'manutencoes.db', autoload: true });
        dbManutencao.find({ veiculo_id: idCarro }, (err: any, docs: any[]) => {
            callback(docs || []);
        });
    }

    // Adicionar Manutenção
    public adicionarManutencao(idCarro: string, dados: any, callback: (novo: any) => void): void {
        const dbManutencao = new Datastore({ filename: 'manutencoes.db', autoload: true });
        const novaManutencao = { ...dados, veiculo_id: idCarro };
        dbManutencao.insert(novaManutencao, (err: any, newDoc: any) => {
            callback(newDoc);
        });
    }

    // Stats
    public obterStats(callback: (stats: any) => void): void {
        this.db.count({}, (err: any, count: number) => {
            // Cálculo fictício de custo total para o exemplo
            const dbManutencao = new Datastore({ filename: 'manutencoes.db', autoload: true });
            dbManutencao.find({}, (errM: any, docsM: any[]) => {
                const totalCusto = docsM ? docsM.reduce((acc, curr) => acc + (curr.custo || 0), 0) : 0;
                callback({ totalCarros: count, totalCusto: totalCusto });
            });
        });
    }
}