import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { Veiculos, IVeiculo } from "./veiculos";

const app = express();
app.use(express.json());
app.use(cors());

const veiculos = new Veiculos();
// AVISO: Em produção, usa variáveis de ambiente (.env) para chaves secretas
const SECRET_KEY = "minha_chave_secreta_super_segura"; 

// Base de dados simples de utilizadores em memória (RAM)
// Nota: Se reiniciares o servidor, esta lista limpa-se!
const usersDB: any[] = [];

// Interface para adicionar o objeto 'user' ao Request
interface AuthRequest extends Request {
    user?: any;
}

// --- MIDDLEWARE DE AUTENTICAÇÃO ---
const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Formato: "Bearer TOKEN"

    if (!token) return res.sendStatus(401); // Sem autorização

    jwt.verify(token, SECRET_KEY, (err: any, user: any) => {
        if (err) return res.sendStatus(403); // Token inválido ou expirado
        req.user = user;
        next();
    });
};

// ========================================================
// ROTAS DE AUTENTICAÇÃO
// ========================================================

// REGISTAR
app.post("/auth/register", async (req: Request, res: Response) => {
    const { email, password, firstName, lastName } = req.body;
    
    if (!firstName || !lastName) {
        return res.status(400).json({ message: "Nome e Sobrenome são obrigatórios." });
    }

    const userExists = usersDB.find(u => u.email === email);
    if (userExists) {
        return res.status(400).json({ message: "Este email já está registado." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = { 
        id: Date.now().toString(), 
        email, 
        password: hashedPassword, 
        firstName, 
        lastName 
    };
    
    usersDB.push(user);
    res.status(201).json({ message: "Utilizador registado com sucesso" });
});

// LOGIN
app.post("/auth/login", async (req: Request, res: Response) => {
    const { email, password } = req.body;
    const user = usersDB.find(u => u.email === email);
    
    if (!user) {
        return res.status(400).json({ message: "Utilizador não encontrado." });
    }

    if (await bcrypt.compare(password, user.password)) {
        // Criar token
        const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY);
        
        // Devolver token e dados do utilizador
        res.json({ 
            token, 
            email: user.email, 
            firstName: user.firstName, 
            lastName: user.lastName 
        });
    } else {
        res.status(403).json({ message: "Password incorreta." });
    }
});

// ATUALIZAR PERFIL
app.put("/auth/update", authenticateToken, async (req: AuthRequest, res: Response) => {
    const { firstName, lastName, email, newPassword } = req.body;
    const userId = req.user.id;

    // Encontrar utilizador
    const userIndex = usersDB.findIndex(u => u.id === userId);
    
    // Se o servidor reiniciou, o user pode já não existir na memória
    if (userIndex === -1) {
        return res.status(404).json({ message: "Sessão inválida ou utilizador não encontrado. Por favor faça Login novamente." });
    }

    const user = usersDB[userIndex];

    // 1. Validar se o novo email já está a ser usado por outra pessoa
    if (email && email !== user.email) {
        const emailTaken = usersDB.find(u => u.email === email && u.id !== userId);
        if (emailTaken) {
            return res.status(400).json({ message: "Este email já está em uso por outra conta." });
        }
        user.email = email;
    }

    // 2. Atualizar Nomes
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;

    // 3. Atualizar Password (apenas se o campo não estiver vazio)
    if (newPassword && newPassword.trim() !== "") {
        user.password = await bcrypt.hash(newPassword, 10);
    }

    // Guardar alterações
    usersDB[userIndex] = user;

    // Gerar novo token com os dados atualizados
    const newToken = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY);

    res.json({ 
        message: "Perfil atualizado com sucesso!",
        token: newToken,
        user: { email: user.email, firstName: user.firstName, lastName: user.lastName }
    });
});

// ========================================================
// ROTAS VEÍCULOS (Protegidas)
// ========================================================

// LISTAR (Apenas os carros do utilizador logado)
app.get("/veiculos", authenticateToken, (req: AuthRequest, res: Response) => {
    veiculos.listar((dados: IVeiculo[]) => {
        // Filtra pelo ID do dono (que vem do token)
        const meusCarros = dados.filter((c) => c.ownerId === req.user.id);
        res.json(meusCarros);
    });
});

// ADICIONAR (Associa o carro ao utilizador logado)
app.post("/veiculos", authenticateToken, (req: AuthRequest, res: Response) => {
    const novoCarro = { ...req.body, ownerId: req.user.id };
    veiculos.adicionar(novoCarro, (novo: IVeiculo) => res.json(novo));
});

// REMOVER
app.delete("/veiculos/:id", authenticateToken, (req: Request, res: Response) => {
    veiculos.remover(req.params.id, (num: number) => res.json({ removidos: num }));
});

// ATUALIZAR
app.put("/veiculos/:id", authenticateToken, (req: Request, res: Response) => {
    veiculos.atualizar(req.params.id, req.body, (num: number) => res.json({ atualizados: num }));
});

// ========================================================
// ROTAS MANUTENÇÃO & EXTRAS
// ========================================================

app.get("/veiculos/:id/manutencoes", authenticateToken, (req: Request, res: Response) => {
    veiculos.listarManutencoes(req.params.id, (dados: any[]) => res.json(dados));
});

app.post("/veiculos/:id/manutencoes", authenticateToken, (req: Request, res: Response) => {
    veiculos.adicionarManutencao(req.params.id, req.body, (novo: any) => res.json(novo));
});

app.get("/dashboard/stats", authenticateToken, (req: Request, res: Response) => {
    veiculos.obterStats((stats: any) => res.json(stats));
});

const PORT = process.env.PORT || 8000; // Usa a porta da nuvem ou 8000 localmente

// Iniciar servidor
app.listen(PORT, () => {
    console.log("------------------------------------------------");
    console.log("🚀 Servidor MyGarage a correr na porta PORT");
    console.log("🔒 Sistema de Login Ativo (JSON responses)");
    console.log("------------------------------------------------");
});