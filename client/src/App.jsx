import React from 'react';
import './App.css';

// Define API URL (Cloud ou Local)
const VITE_API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

// --- DADOS ---
const CAR_DB = {
  "Audi": ["A1", "A3", "A4", "A5", "A6", "Q2", "Q3", "Q5", "Q7", "TT", "R8"],
  "BMW": ["Série 1", "Série 2", "Série 3", "Série 4", "Série 5", "X1", "X3", "X5", "X6", "Z4"],
  "Mercedes-Benz": ["Classe A", "Classe B", "Classe C", "Classe E", "Classe S", "CLA", "GLA", "GLC"],
  "Volkswagen": ["Polo", "Golf", "Passat", "T-Roc", "Tiguan", "Touareg", "ID.3", "ID.4"],
  "Renault": ["Clio", "Megane", "Captur", "Arkana", "Kadjar", "Zoe"],
  "Peugeot": ["208", "308", "508", "2008", "3008", "5008"],
  "Toyota": ["Yaris", "Corolla", "C-HR", "RAV4", "Camry", "Supra"],
  "Ford": ["Fiesta", "Focus", "Puma", "Kuga", "Mustang"],
  "Fiat": ["500", "500X", "Panda", "Tipo"],
  "Opel": ["Corsa", "Astra", "Mokka", "Grandland"],
  "Seat": ["Ibiza", "Leon", "Arona", "Ateca"],
  "Nissan": ["Micra", "Juke", "Qashqai", "Leaf"],
  "Hyundai": ["i20", "i30", "Kona", "Tucson"],
  "Kia": ["Rio", "Ceed", "Stonic", "Sportage"],
  "Volvo": ["V40", "V60", "XC40", "XC60", "XC90"],
  "Tesla": ["Model 3", "Model Y", "Model S", "Model X"],
  "Porsche": ["911", "Cayenne", "Macan", "Panamera"],
  "Ferrari": ["488", "F8", "Roma"],
  "Outra": ["Outro Modelo"]
};

const FUEL_OPTIONS = ["Diesel", "Gasolina", "Elétrico", "Híbrido", "GPL"];
const SEGMENT_OPTIONS = ["Citadino", "Sedan", "Station", "SUV", "Coupe", "Comercial", "Cabriolet"];

class App extends React.Component {
  constructor(props) {
    super(props);
    this.fileInputRef = React.createRef();
    // Referência para detetar cliques fora
    this.wrapperRef = React.createRef();
    
    this.state = {
      theme: 'light', 
      
      // AUTH & USER
      token: localStorage.getItem('token') || null,
      userName: localStorage.getItem('userName') || null,
      userEmail: localStorage.getItem('userEmail') || null,
      showAuthModal: false, authMode: 'login', authEmail: '', authPassword: '', authFirstName: '', authLastName: '',
      showProfileModal: false, editProfileFirst: '', editProfileLast: '', editProfileEmail: '', editProfilePass: '',

      veiculos: [],
      stats: { totalCarros: 0, totalCusto: 0 },
      guestManutencoes: [],
      
      // FORM CARRO
      novaMarca: "", novoModelo: "", novoAno: "", novoKm: "", novaImagem: "",
      novoSegmento: "", novoCombustivel: "", novaMatricula: "",
      
      // FILTROS
      searchQuery: "", mainFilterMarca: "", mainFilterAno: "", activeDropdown: null, 
      
      // MANUTENÇÕES
      carroSelecionado: null, manutencoesAtuais: [], novoServicoTipo: "", novoServicoData: "", novoServicoCusto: "", novoServicoDesc: "",
      filtroDataInicio: "", filtroDataFim: "", filtroPrecoMin: "", filtroPrecoMax: "", filtrosAplicados: { inicio: "", fim: "", min: "", max: "" },

      carroParaEditar: null
    };
  }

  componentDidMount() {
    if (this.state.token) { this.carregarGaragem(); this.carregarStats(); }
    // Adiciona o detetor de cliques ao iniciar
    document.addEventListener('mousedown', this.handleClickOutside);
  }

  componentWillUnmount() {
    // Remove o detetor de cliques ao sair para não dar erro
    document.removeEventListener('mousedown', this.handleClickOutside);
  }

  // --- NOVA FUNÇÃO PARA FECHAR MENUS ---
  handleClickOutside = (event) => {
    // Se o clique não foi dentro de um elemento com a classe "input-with-arrow" ou dropdown-list
    if (this.state.activeDropdown && !event.target.closest('.input-with-arrow') && !event.target.closest('.dropdown-list')) {
      this.closeDropdowns();
    }
  };

  toggleTheme = () => { this.setState((prevState) => ({ theme: prevState.theme === 'dark' ? 'light' : 'dark' })); };
  
  // --- AUTH ---
  toggleAuthModal = () => this.setState({ showAuthModal: !this.state.showAuthModal, authEmail:'', authPassword:'', authFirstName:'', authLastName:'' });
  authHeaders = () => ({ "Content-Type": "application/json", "Authorization": `Bearer ${this.state.token}` });

  handleAuth = () => {
    const { authMode, authEmail, authPassword, authFirstName, authLastName } = this.state;
    const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
    const payload = { email: authEmail, password: authPassword };
    if (authMode === 'register') { payload.firstName = authFirstName; payload.lastName = authLastName; }

    fetch(`${VITE_API_URL}${endpoint}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
    })
    .then(async res => { const data = await res.json().catch(() => ({})); if (!res.ok) throw new Error(data.message || 'Erro'); return data; })
    .then(data => {
      if (authMode === 'login') {
        const fullName = `${data.firstName} ${data.lastName}`;
        localStorage.setItem('token', data.token); localStorage.setItem('userName', fullName); localStorage.setItem('userEmail', data.email);
        this.setState({ token: data.token, userName: fullName, userEmail: data.email, showAuthModal: false }, () => { this.carregarGaragem(); this.carregarStats(); });
      } else { alert("Conta criada! Faça login."); this.setState({ authMode: 'login' }); }
    }).catch(err => alert(err.message));
  };

  handleLogout = () => {
    localStorage.removeItem('token'); localStorage.removeItem('userName'); localStorage.removeItem('userEmail');
    this.setState({ token: null, userName: null, userEmail: null, veiculos: [], stats: { totalCarros: 0, totalCusto: 0 }, guestManutencoes: [] });
  };

  // --- PERFIL ---
  openProfileModal = () => {
    const names = (this.state.userName || "").split(" ");
    this.setState({ showProfileModal: true, editProfileFirst: names[0] || "", editProfileLast: names.slice(1).join(" ") || "", editProfileEmail: this.state.userEmail || "", editProfilePass: "" });
  };

  handleUpdateProfile = () => {
    const { editProfileFirst, editProfileLast, editProfileEmail, editProfilePass } = this.state;
    fetch(`${VITE_API_URL}/auth/update`, {
      method: "PUT", headers: this.authHeaders(),
      body: JSON.stringify({ firstName: editProfileFirst, lastName: editProfileLast, email: editProfileEmail, newPassword: editProfilePass })
    })
    .then(async res => { const text = await res.text(); try { return JSON.parse(text); } catch { if (!res.ok) throw new Error(text || 'Erro'); return text; } })
    .then(data => {
      const fullName = `${data.user.firstName} ${data.user.lastName}`;
      localStorage.setItem('token', data.token); localStorage.setItem('userName', fullName); localStorage.setItem('userEmail', data.user.email);
      this.setState({ token: data.token, userName: fullName, userEmail: data.user.email, showProfileModal: false });
      alert("Perfil atualizado!");
    }).catch(err => alert(err.message));
  };

  // --- EXPORTAR / IMPORTAR ---
  exportarDadosCompleto = async () => {
    const { veiculos, token, guestManutencoes } = this.state;
    if (veiculos.length === 0) return alert("Sem veículos.");
    try {
      let dadosCompletos = [];
      if (token) {
        const promessas = veiculos.map(async (carro) => {
          if (!carro._id) return { ...carro, historico_manutencoes: [] };
          try {
            const res = await fetch(`${VITE_API_URL}/veiculos/${carro._id}/manutencoes`, { headers: this.authHeaders() });
            if (!res.ok) return { ...carro, historico_manutencoes: [] };
            const manutencoes = await res.json();
            return { ...carro, historico_manutencoes: Array.isArray(manutencoes) ? manutencoes : [] };
          } catch { return { ...carro, historico_manutencoes: [] }; }
        });
        dadosCompletos = await Promise.all(promessas);
      } else {
        dadosCompletos = veiculos.map(carro => ({ ...carro, historico_manutencoes: guestManutencoes.filter(m => m.veiculo_id === carro._id) }));
      }
      const blob = new Blob([JSON.stringify(dadosCompletos, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `Garagem_${this.state.userName || 'Convidado'}.json`; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    } catch (err) { alert("Erro ao exportar."); }
  };

  handleFileImport = (event) => {
    const file = event.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const importedData = JSON.parse(e.target.result);
        if (!Array.isArray(importedData)) throw new Error("JSON inválido.");
        let novosVeiculos = []; let novasManutencoes = [];
        if (this.state.token) {
          for (const car of importedData) {
            const { _id, historico_manutencoes, ...carData } = car;
            const resCar = await fetch(`${VITE_API_URL}/veiculos`, { method: "POST", headers: this.authHeaders(), body: JSON.stringify(carData) });
            const newCar = await resCar.json();
            novosVeiculos.push(newCar);
            if (historico_manutencoes && Array.isArray(historico_manutencoes)) {
              for (const maint of historico_manutencoes) {
                const { _id, veiculo_id, ...maintData } = maint;
                await fetch(`${VITE_API_URL}/veiculos/${newCar._id}/manutencoes`, { method: "POST", headers: this.authHeaders(), body: JSON.stringify(maintData) });
              }
            }
          }
          this.carregarGaragem(); alert("Importação concluída!");
        } else {
          importedData.forEach(car => {
            const newId = "guest_" + Date.now() + Math.random().toString(36).substr(2, 9);
            const { _id, historico_manutencoes, ...carData } = car;
            novosVeiculos.push({ ...carData, _id: newId });
            if (historico_manutencoes && Array.isArray(historico_manutencoes)) {
              historico_manutencoes.forEach(m => {
                const { _id, veiculo_id, ...mData } = m;
                novasManutencoes.push({ ...mData, _id: "gm_" + Date.now() + Math.random(), veiculo_id: newId });
              });
            }
          });
          this.setState(prev => ({ veiculos: [...prev.veiculos, ...novosVeiculos], guestManutencoes: [...prev.guestManutencoes, ...novasManutencoes], stats: { ...prev.stats, totalCarros: prev.stats.totalCarros + novosVeiculos.length } }));
          alert("Carros importados!");
        }
      } catch (err) { alert("Erro ao ler."); }
      event.target.value = null;
    };
    reader.readAsText(file);
  };

  // --- API ---
  carregarGaragem = () => { if(!this.state.token) return; fetch(`${VITE_API_URL}/veiculos`, { headers: this.authHeaders() }).then(r=>r.json()).then(d=>this.setState({ veiculos: Array.isArray(d)?d:[] })).catch(console.error); };
  carregarStats = () => { if(!this.state.token) return; fetch(`${VITE_API_URL}/dashboard/stats`, { headers: this.authHeaders() }).then(r=>r.json()).then(d=>this.setState({ stats:d })).catch(console.error); }
  formatarMatricula = (v) => { const l = v.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().substring(0, 6); if (l.length > 4) return `${l.slice(0, 2)}-${l.slice(2, 4)}-${l.slice(4)}`; else if (l.length > 2) return `${l.slice(0, 2)}-${l.slice(2)}`; return l; };
  handleMatriculaChange = (e) => this.setState({ novaMatricula: this.formatarMatricula(e.target.value) });
  handleEditMatriculaChange = (e) => this.atualizarCampoEdicao('matricula', this.formatarMatricula(e.target.value));

  adicionarCarro = () => {
    const { novaMarca, novoModelo, novoAno, novoKm, novoSegmento, novoCombustivel, novaMatricula, novaImagem } = this.state;
    if (!novaMarca || !novoModelo || !novoAno || !novoKm || !novoSegmento || !novoCombustivel || !novaMatricula) return alert("Preencha campos.");
    const novoCarro = { marca: novaMarca, modelo: novoModelo, ano: parseInt(novoAno), km_atuais: parseInt(novoKm), imagem_url: novaImagem || "https://placehold.co/600x400?text=Sem+Foto", segmento: novoSegmento, combustivel: novoCombustivel, matricula: novaMatricula };
    if (this.state.token) {
      fetch(`${VITE_API_URL}/veiculos`, { method: "POST", headers: this.authHeaders(), body: JSON.stringify(novoCarro) }).then(() => { this.setState({ novaMarca: "", novoModelo: "", novoAno: "", novoKm: "", novaImagem: "", novoSegmento: "", novoCombustivel: "", novaMatricula: "" }); this.carregarGaragem(); });
    } else {
      this.setState(p => ({ veiculos: [...p.veiculos, { ...novoCarro, _id: "g_"+Date.now() }], novaMarca: "", novoModelo: "", novoAno: "", novoKm: "", novaImagem: "", novoSegmento: "", novoCombustivel: "", novaMatricula: "" }));
    }
  };
  apagarCarro = (id) => { if(!window.confirm("Vender?")) return; if (this.state.token) fetch(`${VITE_API_URL}/veiculos/${id}`, { method: "DELETE", headers: this.authHeaders() }).then(() => this.carregarGaragem()); else this.setState(p => ({ veiculos: p.veiculos.filter(v => v._id !== id) })); };
  guardarEdicao = () => { const c = this.state.carroParaEditar; if (this.state.token) fetch(`${VITE_API_URL}/veiculos/${c._id}`, { method: "PUT", headers: this.authHeaders(), body: JSON.stringify(c) }).then(() => { this.setState({ carroParaEditar: null }); this.carregarGaragem(); }); else this.setState(p => ({ veiculos: p.veiculos.map(v => v._id === c._id ? c : v), carroParaEditar: null })); };
  abrirManutencoes = (c) => {
    this.setState({ carroSelecionado: c, filtroDataInicio: "", filtroDataFim: "", filtroPrecoMin: "", filtroPrecoMax: "", filtrosAplicados: { inicio: "", fim: "", min: "", max: "" } });
    if (this.state.token) fetch(`${VITE_API_URL}/veiculos/${c._id}/manutencoes`, { headers: this.authHeaders() }).then(r=>r.json()).then(d=>this.setState({ manutencoesAtuais: d }));
    else this.setState({ manutencoesAtuais: this.state.guestManutencoes.filter(m => m.veiculo_id === c._id) });
  };
  adicionarManutencao = () => {
    const id = this.state.carroSelecionado._id; const s = { tipo: this.state.novoServicoTipo, data_servico: this.state.novoServicoData, custo: parseFloat(this.state.novoServicoCusto), descricao: this.state.novoServicoDesc };
    if (this.state.token) fetch(`${VITE_API_URL}/veiculos/${id}/manutencoes`, { method: "POST", headers: this.authHeaders(), body: JSON.stringify(s) }).then(() => { this.setState({ novoServicoTipo: "", novoServicoData: "", novoServicoCusto: "", novoServicoDesc: "" }); this.abrirManutencoes(this.state.carroSelecionado); });
    else { const nm = { ...s, _id: "gm_"+Date.now(), veiculo_id: id }; this.setState(p => ({ guestManutencoes: [...p.guestManutencoes, nm], manutencoesAtuais: [...p.manutencoesAtuais, nm], novoServicoTipo: "", novoServicoData: "", novoServicoCusto: "", novoServicoDesc: "" })); }
  };

  // UI Helpers
  abrirEdicao = (c) => this.setState({ carroParaEditar: { ...c } });
  atualizarCampoEdicao = (f, v) => this.setState(p => ({ carroParaEditar: { ...p.carroParaEditar, [f]: v } }));
  fecharModais = () => this.setState({ carroSelecionado: null, carroParaEditar: null, manutencoesAtuais: [] });
  aplicarFiltros = () => this.setState({ filtrosAplicados: { inicio: this.state.filtroDataInicio, fim: this.state.filtroDataFim, min: this.state.filtroPrecoMin, max: this.state.filtroPrecoMax } });
  limparFiltros = () => this.setState({ filtroDataInicio: "", filtroDataFim: "", filtroPrecoMin: "", filtroPrecoMax: "", filtrosAplicados: { inicio: "", fim: "", min: "", max: "" } });
  getFilteredCars = () => {
    const { veiculos, searchQuery, mainFilterMarca, mainFilterAno } = this.state;
    return veiculos.filter(c => {
      const q = searchQuery.toLowerCase(); const txt = c.matricula.toLowerCase().includes(q) || c.marca.toLowerCase().includes(q) || c.modelo.toLowerCase().includes(q);
      const m = mainFilterMarca ? c.marca === mainFilterMarca : true; const a = mainFilterAno ? c.ano === parseInt(mainFilterAno) : true; return txt && m && a;
    });
  };
  getManutencoesFiltradas = () => {
    const { manutencoesAtuais, filtrosAplicados } = this.state;
    return manutencoesAtuais.filter(i => {
      let v = true; if (filtrosAplicados.inicio && i.data_servico < filtrosAplicados.inicio) v = false;
      if (filtrosAplicados.fim && i.data_servico > filtrosAplicados.fim) v = false;
      if (filtrosAplicados.min && i.custo < parseFloat(filtrosAplicados.min)) v = false;
      if (filtrosAplicados.max && i.custo > parseFloat(filtrosAplicados.max)) v = false; return v;
    });
  };
  toggleDropdown = (n) => this.setState({ activeDropdown: n });
  closeDropdowns = () => this.setState({ activeDropdown: null });
  selectOption = (e, f, v) => { e.preventDefault(); e.stopPropagation(); this.setState({ [f]: v, activeDropdown: null }); }
  selectMarca = (e, m) => { e.preventDefault(); e.stopPropagation(); this.setState({ novaMarca: m, novoModelo: "", activeDropdown: null }); }
  handleKeyDown = (e) => { if (e.key === 'Enter') this.closeDropdowns(); }
  getWrapperStyle = (n) => (this.state.activeDropdown === n ? { zIndex: 1600, position: 'relative' } : {});

  render() {
    const anos = []; const ano = new Date().getFullYear(); for(let i=ano; i>=1980; i--) anos.push(i);
    const listaKms = []; for(let i=0; i<=300000; i+=5000) listaKms.push(i);
    const listaPrecos = [0, 50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 5000];
    const todasMarcas = Object.keys(CAR_DB).sort();
    const marcasFiltradas = todasMarcas.filter(m => m.toLowerCase().includes(this.state.novaMarca.toLowerCase()));
    let modelosDisponiveis = this.state.novaMarca ? (CAR_DB[this.state.novaMarca] || []) : [];
    const modelosFiltrados = modelosDisponiveis.filter(m => m.toLowerCase().includes(this.state.novoModelo.toLowerCase()));
    
    // FILTROS COMBUSTIVEL E SEGMENTO (Para pesquisa)
    const fuelsFiltrados = FUEL_OPTIONS.filter(f => f.toLowerCase().includes((this.state.novoCombustivel || "").toLowerCase()));
    const segmentsFiltrados = SEGMENT_OPTIONS.filter(s => s.toLowerCase().includes((this.state.novoSegmento || "").toLowerCase()));

    const filteredCars = this.getFilteredCars();
    const manutencoesVisiveis = this.getManutencoesFiltradas();
    const totalGasto = manutencoesVisiveis.reduce((acc, curr) => acc + curr.custo, 0).toFixed(2);

    return (
      <div className={`app-container ${this.state.theme === 'light' ? 'light-mode' : ''}`}>
        
        {/* IMPORTANTE: Removi o "div gigante" anterior que bloqueava o ecrã. Agora o handleClickOutside trata disto. */}

        <div className="dashboard">
          <div className="header-container">
            <h1>MyGarage Manager</h1>
            <div className="header-actions">
              <button className="theme-toggle-btn" onClick={this.toggleTheme}>{this.state.theme === 'dark' ? '☀️' : '🌙'}</button>
              <input type="file" ref={this.fileInputRef} style={{display:'none'}} onChange={this.handleFileImport} accept=".json" />
              <button className="import-btn" onClick={() => this.fileInputRef.current.click()}>📤 Importar</button>
              <button className="export-btn" onClick={this.exportarDadosCompleto}>📥 Exportar</button>
              {this.state.token ? (
                <><button className="profile-btn" onClick={this.openProfileModal}>Olá, {this.state.userName} ✏️</button><button className="login-btn" onClick={this.handleLogout}>Sair</button></>
              ) : (
                <button className="login-btn" onClick={this.toggleAuthModal}>👤 Login / Criar Conta</button>
              )}
            </div>
          </div>

          {!this.state.token && <div style={{textAlign:'center', padding:'20px', background:'var(--bg-card)', marginBottom:'20px', borderRadius:'8px', border:'1px solid var(--border-color)'}}><p style={{margin:0, color:'var(--text-muted)'}}>Estás em <strong>Modo Convidado</strong>. Os dados não serão guardados se saíres da página.</p></div>}

          <div className="add-car-form">
            <h3 style={{marginTop:0, marginBottom:'20px', borderLeft:'4px solid var(--primary-color)', paddingLeft:'10px', color: 'var(--text-main)'}}>Adicionar Veículo</h3>
            <div className="form-grid">
              
              {/* MARCA */}
              <div className="input-with-arrow col-2" style={this.getWrapperStyle('marca')}>
                <input placeholder="Selecione a Marca *" value={this.state.novaMarca} onChange={(e) => this.setState({ novaMarca: e.target.value, novoModelo: "" })} onFocus={() => this.toggleDropdown('marca')} onClick={() => this.toggleDropdown('marca')} onKeyDown={this.handleKeyDown}/>
                {this.state.activeDropdown === 'marca' && <ul className="dropdown-list">{marcasFiltradas.map(m => <li key={m} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectMarca(e, m); }}>{m}</li>)}</ul>}
              </div>

              {/* MODELO */}
              <div className="input-with-arrow col-2" style={this.getWrapperStyle('modelo')}>
                <input placeholder="Modelo *" value={this.state.novoModelo} onChange={(e) => this.setState({ novoModelo: e.target.value })} onFocus={() => this.toggleDropdown('modelo')} onClick={() => this.toggleDropdown('modelo')} onKeyDown={this.handleKeyDown} disabled={!this.state.novaMarca} style={{opacity: this.state.novaMarca ? 1 : 0.6}}/>
                {this.state.activeDropdown === 'modelo' && <ul className="dropdown-list">{modelosFiltrados.map(m => <li key={m} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectOption(e, 'novoModelo', m); }}>{m}</li>)}</ul>}
              </div>

              {/* ANO */}
              <div className="input-with-arrow" style={this.getWrapperStyle('ano')}>
                <input placeholder="Ano *" type="number" value={this.state.novoAno} onChange={(e) => this.setState({ novoAno: e.target.value })} onFocus={() => this.toggleDropdown('ano')} onClick={() => this.toggleDropdown('ano')} onKeyDown={this.handleKeyDown}/>
                {this.state.activeDropdown === 'ano' && <ul className="dropdown-list">{anos.map(a => <li key={a} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectOption(e, 'novoAno', a); }}>{a}</li>)}</ul>}
              </div>

              {/* COMBUSTIVEL */}
              <div className="input-with-arrow" style={this.getWrapperStyle('combustivel')}>
                <input placeholder="Combustível *" value={this.state.novoCombustivel} onChange={(e) => this.setState({ novoCombustivel: e.target.value })} onFocus={() => this.toggleDropdown('combustivel')} onClick={() => this.toggleDropdown('combustivel')} onKeyDown={this.handleKeyDown}/>
                {this.state.activeDropdown === 'combustivel' && <ul className="dropdown-list">{fuelsFiltrados.map(f => <li key={f} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectOption(e, 'novoCombustivel', f); }}>{f}</li>)}</ul>}
              </div>

              {/* SEGMENTO */}
              <div className="input-with-arrow" style={this.getWrapperStyle('segmento')}>
                <input placeholder="Segmento *" value={this.state.novoSegmento} onChange={(e) => this.setState({ novoSegmento: e.target.value })} onFocus={() => this.toggleDropdown('segmento')} onClick={() => this.toggleDropdown('segmento')} onKeyDown={this.handleKeyDown}/>
                {this.state.activeDropdown === 'segmento' && <ul className="dropdown-list">{segmentsFiltrados.map(s => <li key={s} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectOption(e, 'novoSegmento', s); }}>{s}</li>)}</ul>}
              </div>

              <div><input placeholder="Matrícula (ex: AA-00-AA) *" value={this.state.novaMatricula} onChange={this.handleMatriculaChange} style={{textTransform: 'uppercase'}}/></div>
              <div className="input-with-arrow" style={this.getWrapperStyle('km')}>
                <input type="number" placeholder="Quilómetros *" value={this.state.novoKm} onChange={(e) => this.setState({ novoKm: e.target.value })} onFocus={() => this.toggleDropdown('km')} onClick={() => this.toggleDropdown('km')} onKeyDown={this.handleKeyDown} />
                {this.state.activeDropdown === 'km' && <ul className="dropdown-list">{listaKms.map(km => <li key={km} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectOption(e, 'novoKm', km); }}>{km} km</li>)}</ul>}
              </div>
              <div className="col-3"><input placeholder="URL da Imagem (Opcional)..." value={this.state.novaImagem} onChange={(e) => this.setState({ novaImagem: e.target.value })} /></div>
              <div className="col-4"><button className="add-btn" onClick={this.adicionarCarro}>+ Adicionar Carro</button></div>
            </div>
          </div>

          <div className="main-toolbar">
            <div className="toolbar-left"><input className="search-input" placeholder="Pesquisar Matrícula ou Marca..." value={this.state.searchQuery} onChange={(e) => this.setState({searchQuery: e.target.value})} /></div>
            <div className="toolbar-center">Total: {filteredCars.length} viaturas</div>
            <div className="toolbar-right">
              <div className="input-with-arrow filter-input-small" style={this.getWrapperStyle('mainFilterMarca')}>
                <input placeholder="Todas as Marcas" value={this.state.mainFilterMarca} onChange={(e) => this.setState({mainFilterMarca: e.target.value})} onFocus={() => this.toggleDropdown('mainFilterMarca')} onClick={() => this.toggleDropdown('mainFilterMarca')}/>
                {this.state.activeDropdown === 'mainFilterMarca' && <ul className="dropdown-list"><li className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectOption(e, 'mainFilterMarca', ''); }}>Todas</li>{todasMarcas.map(m => <li key={m} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectOption(e, 'mainFilterMarca', m); }}>{m}</li>)}</ul>}
              </div>
              <div className="input-with-arrow filter-input-small" style={this.getWrapperStyle('mainFilterAno')}>
                <input placeholder="Todos os Anos" value={this.state.mainFilterAno} onChange={(e) => this.setState({mainFilterAno: e.target.value})} onFocus={() => this.toggleDropdown('mainFilterAno')} onClick={() => this.toggleDropdown('mainFilterAno')}/>
                {this.state.activeDropdown === 'mainFilterAno' && <ul className="dropdown-list"><li className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectOption(e, 'mainFilterAno', ''); }}>Todos</li>{anos.map(a => <li key={a} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectOption(e, 'mainFilterAno', a); }}>{a}</li>)}</ul>}
              </div>
            </div>
          </div>

          <div className="garage-grid">
            {filteredCars.map(carro => (
              <div key={carro._id} className="car-card">
                <img src={carro.imagem_url} alt={carro.modelo} className="car-image" onError={(e) => { e.target.src = "https://placehold.co/600x400?text=Sem+Foto"; }} />
                <div className="car-info">
                  <h2>{carro.marca} {carro.modelo}</h2>
                  <div className="car-details"><span className="tag">{carro.ano}</span><span className="tag">{carro.km_atuais} km</span><span className="tag">{carro.combustivel}</span><span className="tag">{carro.matricula}</span></div>
                  <div className="card-actions">
                    <button className="btn-small btn-blue" onClick={() => this.abrirManutencoes(carro)}>Manutenção</button>
                    <button className="btn-small btn-yellow" onClick={() => this.abrirEdicao(carro)}>Editar</button>
                    <button className="btn-small btn-red" onClick={() => this.apagarCarro(carro._id)}>Vender</button>
                  </div>
                </div>
              </div>
            ))}
            {filteredCars.length === 0 && <p style={{gridColumn:'1/-1', textAlign:'center', color:'var(--text-muted)'}}>Nenhum veículo encontrado.</p>}
          </div>

          {/* MODAL AUTH */}
          {this.state.showAuthModal && (
            <div className="modal-overlay">
              <div className="modal-content" style={{maxWidth: '400px'}}>
                <div style={{display:'flex', justifyContent:'space-between', marginBottom:'20px'}}>
                   <h3 style={{margin:0}}>Autenticação</h3>
                   <button onClick={this.toggleAuthModal} style={{border:'none', background:'none', fontSize:'1.5rem', cursor:'pointer', color:'var(--text-main)'}}>X</button>
                </div>
                <div className="auth-tabs">
                  <div className={`auth-tab ${this.state.authMode === 'login' ? 'active' : ''}`} onClick={() => this.setState({authMode:'login'})}>Login</div>
                  <div className={`auth-tab ${this.state.authMode === 'register' ? 'active' : ''}`} onClick={() => this.setState({authMode:'register'})}>Criar Conta</div>
                </div>
                <div style={{marginBottom:'20px'}}>
                  {this.state.authMode === 'register' && (
                    <><input className="auth-input" type="text" placeholder="Nome" value={this.state.authFirstName} onChange={e => this.setState({authFirstName: e.target.value})} /><input className="auth-input" type="text" placeholder="Sobrenome" value={this.state.authLastName} onChange={e => this.setState({authLastName: e.target.value})} /></>
                  )}
                  <input className="auth-input" type="email" placeholder="Email" value={this.state.authEmail} onChange={e => this.setState({authEmail: e.target.value})} />
                  <input className="auth-input" type="password" placeholder="Password" value={this.state.authPassword} onChange={e => this.setState({authPassword: e.target.value})} />
                  <button className="auth-submit-btn" onClick={this.handleAuth}>{this.state.authMode === 'login' ? 'Entrar' : 'Registar'}</button>
                </div>
              </div>
            </div>
          )}

          {/* MODAL PERFIL */}
          {this.state.showProfileModal && (
            <div className="modal-overlay">
              <div className="modal-content" style={{maxWidth: '400px'}}>
                <div style={{display:'flex', justifyContent:'space-between', marginBottom:'20px'}}>
                   <h3 style={{margin:0}}>Editar Perfil</h3>
                   <button onClick={() => this.setState({showProfileModal:false})} style={{border:'none', background:'none', fontSize:'1.5rem', cursor:'pointer', color:'var(--text-main)'}}>X</button>
                </div>
                <div style={{display:'flex', flexDirection:'column', gap:'15px'}}>
                  <input className="auth-input" placeholder="Nome" value={this.state.editProfileFirst} onChange={e => this.setState({editProfileFirst: e.target.value})} />
                  <input className="auth-input" placeholder="Sobrenome" value={this.state.editProfileLast} onChange={e => this.setState({editProfileLast: e.target.value})} />
                  <input className="auth-input" placeholder="Email" value={this.state.editProfileEmail} onChange={e => this.setState({editProfileEmail: e.target.value})} />
                  <input className="auth-input" type="password" placeholder="Nova Password (opcional)" value={this.state.editProfilePass} onChange={e => this.setState({editProfilePass: e.target.value})} />
                  <button className="auth-submit-btn" onClick={this.handleUpdateProfile}>Guardar Alterações</button>
                </div>
              </div>
            </div>
          )}

          {/* MODAL MANUTENÇÕES */}
          {this.state.carroSelecionado && (
            <div className="modal-overlay">
              <div className="modal-content">
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px'}}>
                   <h3 style={{margin:0}}>Manutenções: {this.state.carroSelecionado.marca}</h3>
                   <div style={{display:'flex', alignItems:'center'}}>
                     <span className="total-badge" style={{background: 'var(--primary-color)'}}>Total Gasto: {totalGasto} €</span>
                     <button onClick={this.fecharModais} style={{border:'none', background:'none', fontSize:'1.5rem', cursor:'pointer', color:'var(--text-main)', marginLeft:'15px'}}>X</button>
                   </div>
                </div>
                <div style={{display:'flex', flexDirection:'column', gap:'10px', marginBottom:'20px', borderBottom:'1px solid var(--border-color)', paddingBottom:'20px'}}>
                  <input placeholder="Novo Serviço (ex: Pneus)" value={this.state.novoServicoTipo} onChange={(e) => this.setState({ novoServicoTipo: e.target.value })} />
                  <div style={{display:'flex', gap:'10px'}}>
                    <div style={{width:'150px'}}><input type="date" value={this.state.novoServicoData} onChange={(e) => this.setState({ novoServicoData: e.target.value })} /></div>
                    <div className="input-with-arrow" style={{flex:1, ...this.getWrapperStyle('novoServicoCusto')}}>
                      <input type="number" placeholder="Custo (€)" value={this.state.novoServicoCusto} onChange={(e) => this.setState({ novoServicoCusto: e.target.value })} onFocus={() => this.toggleDropdown('novoServicoCusto')} onClick={() => this.toggleDropdown('novoServicoCusto')} onKeyDown={this.handleKeyDown} />
                      {this.state.activeDropdown === 'novoServicoCusto' && <ul className="dropdown-list">{listaPrecos.map(p => <li key={p} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectOption(e, 'novoServicoCusto', p); }}>{p} €</li>)}</ul>}
                    </div>
                  </div>
                  <input placeholder="Descrição detalhada" value={this.state.novoServicoDesc} onChange={(e) => this.setState({ novoServicoDesc: e.target.value })} />
                  <button className="add-btn" style={{padding:'10px'}} onClick={this.adicionarManutencao}>+ Registar Serviço</button>
                </div>
                <div className="filters-row">
                  <div className="filter-group"><label>Data Início</label><div><input type="date" value={this.state.filtroDataInicio} onChange={e => this.setState({filtroDataInicio: e.target.value})}/></div></div>
                  <div className="filter-group"><label>Data Fim</label><div><input type="date" value={this.state.filtroDataFim} onChange={e => this.setState({filtroDataFim: e.target.value})}/></div></div>
                  <div className="filter-group">
                    <label>Preço Min</label>
                    <div className="input-with-arrow" style={this.getWrapperStyle('filtroPrecoMin')}>
                      <input type="number" placeholder="Min €" value={this.state.filtroPrecoMin} onChange={(e) => this.setState({ filtroPrecoMin: e.target.value })} onFocus={() => this.toggleDropdown('filtroPrecoMin')} onClick={() => this.toggleDropdown('filtroPrecoMin')} onKeyDown={this.handleKeyDown} />
                      {this.state.activeDropdown === 'filtroPrecoMin' && <ul className="dropdown-list">{listaPrecos.map(p => <li key={p} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectOption(e, 'filtroPrecoMin', p); }}>{p} €</li>)}</ul>}
                    </div>
                  </div>
                  <div className="filter-group">
                    <label>Preço Max</label>
                    <div className="input-with-arrow" style={this.getWrapperStyle('filtroPrecoMax')}>
                      <input type="number" placeholder="Max €" value={this.state.filtroPrecoMax} onChange={(e) => this.setState({ filtroPrecoMax: e.target.value })} onFocus={() => this.toggleDropdown('filtroPrecoMax')} onClick={() => this.toggleDropdown('filtroPrecoMax')} onKeyDown={this.handleKeyDown} />
                      {this.state.activeDropdown === 'filtroPrecoMax' && <ul className="dropdown-list">{listaPrecos.map(p => <li key={p} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.selectOption(e, 'filtroPrecoMax', p); }}>{p} €</li>)}</ul>}
                    </div>
                  </div>
                  <button className="btn-apply-filters" onClick={this.aplicarFiltros}>Aplicar</button>
                  <button className="btn-clear-filters" onClick={this.limparFiltros}>Limpar</button>
                </div>
                <div className="total-simple-row">Total Filtrado: <strong>{totalGasto} €</strong></div>
                <div style={{maxHeight:'200px', overflowY:'auto'}}>
                  {manutencoesVisiveis.map(servico => (
                    <div key={servico._id} style={{background:'var(--bg-input)', padding:'10px', marginBottom:'5px', borderRadius:'6px', borderLeft:'4px solid var(--primary-color)', color:'var(--text-main)'}}>
                       <strong>{servico.tipo}</strong> <span style={{float:'right', fontWeight:'bold', color:'var(--primary-color)'}}>{servico.custo}€</span>
                       <br/><small style={{color:'var(--text-muted)'}}>{servico.data_servico} - {servico.descricao}</small>
                    </div>
                  ))}
                  {manutencoesVisiveis.length === 0 && <p style={{textAlign:'center', color:'var(--text-muted)'}}>Sem registos com estes filtros.</p>}
                </div>
              </div>
            </div>
          )}

          {/* MODAL EDIÇÃO */}
          {this.state.carroParaEditar && (
            <div className="modal-overlay">
              <div className="modal-content">
                <div style={{display:'flex', justifyContent:'space-between', marginBottom:'20px'}}>
                   <h3 style={{margin:0}}>Editar {this.state.carroParaEditar.marca}</h3>
                   <button onClick={this.fecharModais} style={{border:'none', background:'none', fontSize:'1.5rem', cursor:'pointer', color:'var(--text-main)'}}>X</button>
                </div>
                <div className="form-grid" style={{display:'flex', flexDirection:'column', gap:'15px'}}>
                  <input placeholder="Marca" value={this.state.carroParaEditar.marca} onChange={e => this.atualizarCampoEdicao('marca', e.target.value)} />
                  <input placeholder="Modelo" value={this.state.carroParaEditar.modelo} onChange={e => this.atualizarCampoEdicao('modelo', e.target.value)} />
                  <div style={{display:'flex', gap:'10px'}}>
                    <div className="input-with-arrow" style={{flex:1, ...this.getWrapperStyle('edit_ano')}}>
                        <input type="number" placeholder="Ano" value={this.state.carroParaEditar.ano} onChange={e => this.atualizarCampoEdicao('ano', parseInt(e.target.value))} onFocus={() => this.toggleDropdown('edit_ano')} onClick={() => this.toggleDropdown('edit_ano')} onKeyDown={this.handleKeyDown} />
                        {this.state.activeDropdown === 'edit_ano' && <ul className="dropdown-list">{anos.map(a => <li key={a} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.atualizarCampoEdicao('ano', a); this.closeDropdowns(); }}>{a}</li>)}</ul>}
                    </div>
                    <div className="input-with-arrow" style={{flex:1, ...this.getWrapperStyle('edit_km')}}>
                        <input type="number" placeholder="KM" value={this.state.carroParaEditar.km_atuais} onChange={e => this.atualizarCampoEdicao('km_atuais', parseInt(e.target.value))} onFocus={() => this.toggleDropdown('edit_km')} onClick={() => this.toggleDropdown('edit_km')} onKeyDown={this.handleKeyDown} />
                        {this.state.activeDropdown === 'edit_km' && <ul className="dropdown-list">{listaKms.map(km => <li key={km} className="dropdown-item" onMouseDown={(e) => { e.preventDefault(); this.atualizarCampoEdicao('km_atuais', km); this.closeDropdowns(); }}>{km} km</li>)}</ul>}
                    </div>
                  </div>
                  <input placeholder="Matrícula" value={this.state.carroParaEditar.matricula} onChange={this.handleEditMatriculaChange} style={{textTransform:'uppercase'}} />
                  <input placeholder="Imagem URL" value={this.state.carroParaEditar.imagem_url} onChange={e => this.atualizarCampoEdicao('imagem_url', e.target.value)} />
                  <button className="add-btn" onClick={this.guardarEdicao}>Guardar Alterações</button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    );
  }
}

export default App;