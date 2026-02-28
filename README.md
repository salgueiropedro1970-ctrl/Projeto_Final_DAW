My Garage Manager é uma aplicação web completa para a gestão de frotas automóveis. 
O projeto foi desenvolvido no âmbito da cadeira de Desenvolvimento de Aplicações Web, focando-se na facilidade de utilização e na portabilidade de dados.

Funcionalidades Principais
  Autenticação Segura: Registo e login de utilizadores com proteção de rotas via JSON Web Tokens (JWT).
  Gestão de Veículos: Adicionar, listar, atualizar e remover veículos da frota.
  Controlo de Manutenções: Registo detalhado de serviços (mudanças de óleo, travões, etc.) e custos associados a cada veículo específico.
  Dashboard de Estatísticas: Visualização rápida do estado da frota e custos totais.
  Portabilidade (JSON): Capacidade de importar e exportar os dados da frota, permitindo o backup local sem dependência estrita de uma base de dados externa.

Stack Tecnológica
  Backend: Node.js com a framework Express.
  Base de Dados: NeDB (base de dados em ficheiro local, ideal para portabilidade).
  Segurança: BCrypt para hashing de passwords e JWT para sessões.
  Frontend: HTML5, CSS3 e JavaScript (React/Vite).

Instruções de Utilização
  1. Requisitos Prévios
  Certifica-te de que tens o Node.js instalado na tua máquina.
  2. Instalação e Configuração
     2.1. Clona o repositório: git clone https://github.com/teu-utilizador/my-garage-manager.git
                               cd my-garage-manager
     2.2. Instala as dependências: npm install
  3. Execução
  Para iniciar o servidor backend: npm start
  A aplicação ficará disponível, por defeito, na porta 8000.

Criar Conta e Login
Como a aplicação utiliza autenticação, o primeiro passo é registar um utilizador. Os dados são processados de forma segura e o acesso às rotas de veículos requer o token gerado no login.

Gestão da Frota
  Adicionar Veículo: Preenche os dados como Marca, Modelo, Matrícula e Quilometragem Atual.
  Registar Manutenção: Dentro da ficha de cada veículo, podes adicionar o tipo de serviço e o custo.

Importação e Exportação (Ficheiros .json)
  Exportar: A aplicação gera um ficheiro .json contendo o array de veículos e o histórico de manutenções.
  Importar: Podes carregar um ficheiro anteriormente exportado. O sistema lê o ficheiro e popula a base de dados local (veiculos.db e manutencoes.db).

Estrutura de Dados (Exemplo)
O modelo de dados segue as interfaces definidas no projeto:
  Veículo: Marca, Modelo, Ano, Matrícula, Km Atuais e URL da Imagem
  Manutenção: Data do Serviço, Tipo de Intervenção, Custo e Descrição.

Autoria e Licença
Nome: Pedro Miguel Lopes Salgueiro
Cadeira: Desenvolvimento de Aplicações Web
Instituição: Universidade Do Algarve
