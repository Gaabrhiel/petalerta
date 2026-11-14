// public/app.js
// Frontend do MVP: uma página só, sem framework, usando fetch + Leaflet.
// Cada ação aqui chama a API, que grava/lê no MongoDB.

// ---------------------------------------------------------------------------
// Estado da aplicação (o que o navegador guarda enquanto o usuário navega)
// ---------------------------------------------------------------------------
const state = {
  tutor: null,
  tutores: [],
  animais: [],
  alertaAtual: null,
  ultimaTab: 'animais',
  // Mapas e camadas
  mapaAlerta: null,
  marcadorAlerta: null,
  localizacao: null,
  mapaBusca: null,
  marcadorBusca: null,
  circuloBusca: null,
  marcadoresResultados: [],
  // Centro padrão: Manaus [latitude, longitude] (formato do Leaflet)
  centroBusca: [-3.119, -60.0217],
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);

const fmtData = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR') : '—');

const fmtDist = (m) => {
  const n = Number(m) || 0;
  return n < 1000 ? `${Math.round(n)} m` : `${(n / 1000).toFixed(1)} km`;
};

const rotuloStatus = (s) =>
  ({
    ativo: 'Ativo',
    em_atendimento: 'Em atendimento',
    resolvido: 'Resolvido',
    cancelado: 'Cancelado',
    nao_lida: 'Não lida',
    lida: 'Lida',
  }[s] || s);

// Chamada padrão à API. Devolve { dados, meta } ou lança um erro com a mensagem.
async function api(path, options = {}) {
  const resposta = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  if (resposta.status === 204) return { dados: null };

  const corpo = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new Error(corpo.erro || `Erro ${resposta.status}`);
  }

  return corpo;
}

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------
async function carregarTutores() {
  try {
    const { dados } = await api('/tutores');
    state.tutores = dados;

    const select = $('select-tutor');
    select.innerHTML = dados.length
      ? dados.map((t) => `<option value="${t._id}">${t.nome} (${t.email})</option>`).join('')
      : '<option value="">Rode: npm run db:init</option>';
  } catch (e) {
    console.error(e);
    $('select-tutor').innerHTML = '<option value="">Erro ao carregar tutores</option>';
  }
}

async function entrar() {
  const id = $('select-tutor').value;
  const tutor = state.tutores.find((t) => t._id === id);

  if (!tutor) {
    alert('Selecione um tutor. Se a lista estiver vazia, rode npm run db:init.');
    return;
  }

  try {
    const { dados } = await api('/login', {
      method: 'POST',
      body: JSON.stringify({ email: tutor.email }),
    });

    state.tutor = dados.tutor;

    $('area-login').classList.add('oculto');
    $('area-usuario').classList.remove('oculto');
    $('usuario-logado').textContent = `Olá, ${state.tutor.nome}`;
    $('tabs').classList.remove('oculto');

    mostrarTab('animais');
    await carregarAnimais();
    await carregarNotificacoes();
    await carregarHistorico();
  } catch (e) {
    alert(e.message);
  }
}

function sair() {
  // Recarregar é a forma mais simples de limpar o estado no MVP.
  location.reload();
}

// ---------------------------------------------------------------------------
// Navegação entre abas e detalhe
// ---------------------------------------------------------------------------
function mostrarTab(nome) {
  state.ultimaTab = nome;

  document.querySelectorAll('#tabs button').forEach((b) => {
    b.classList.toggle('ativo', b.dataset.tab === nome);
  });

  document.querySelectorAll('.tab').forEach((t) => {
    t.classList.toggle('ativo', t.id === `tab-${nome}`);
  });

  $('detalhe').classList.add('oculto');

  // Os mapas precisam ser inicializados quando o container está visível.
  if (nome === 'novo-alerta') {
    initMapaAlerta();
    setTimeout(() => state.mapaAlerta && state.mapaAlerta.invalidateSize(), 100);
  }

  if (nome === 'mapa') {
    initMapaBusca();
    setTimeout(() => state.mapaBusca && state.mapaBusca.invalidateSize(), 100);
  }
}

function mostrarDetalhe() {
  document.querySelectorAll('.tab').forEach((t) => t.classList.remove('ativo'));
  $('detalhe').classList.remove('oculto');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------------------------------------------------------------------------
// Animais
// ---------------------------------------------------------------------------
async function carregarAnimais() {
  if (!state.tutor) return;

  const { dados } = await api(`/animais?tutorId=${state.tutor._id}`);
  state.animais = dados;
  renderAnimais();

  const select = $('alerta-animal');
  select.innerHTML = dados.length
    ? dados.map((a) => `<option value="${a._id}">${a.nome} (${a.especie})</option>`).join('')
    : '<option value="">Cadastre um animal primeiro</option>';
}

function renderAnimais() {
  const lista = $('lista-animais');

  lista.innerHTML = state.animais.length
    ? state.animais
        .map((a) => {
          const atributos =
            a.atributos && Object.keys(a.atributos).length
              ? Object.entries(a.atributos)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(', ')
              : 'nenhum';

          return `
            <div class="item">
              <h4>🐾 ${a.nome}</h4>
              <p><strong>Espécie:</strong> ${a.especie}</p>
              <p><strong>Atributos:</strong> ${atributos}</p>
            </div>
          `;
        })
        .join('')
    : '<p>Nenhum animal cadastrado. Cadastre o primeiro acima.</p>';
}

async function criarAnimal(evento) {
  evento.preventDefault();

  const nome = $('animal-nome').value.trim();
  const especie = $('animal-especie').value;
  let atributos = {};

  const textoAtributos = $('animal-atributos').value.trim();
  if (textoAtributos) {
    try {
      atributos = JSON.parse(textoAtributos);
    } catch {
      alert('Atributos precisam ser um JSON válido. Ex.: {"porte":"medio","cor":"caramelo"}');
      return;
    }
  }

  try {
    await api('/animais', {
      method: 'POST',
      body: JSON.stringify({
        tutorId: state.tutor._id,
        nome,
        especie,
        atributos,
      }),
    });

    $('form-animal').reset();
    await carregarAnimais();
  } catch (e) {
    alert(e.message);
  }
}

// ---------------------------------------------------------------------------
// Novo alerta
// ---------------------------------------------------------------------------
function atualizarCamposTipo() {
  const tipo = $('alerta-tipo').value;
  $('campo-animal').classList.toggle('oculto', tipo !== 'perdido');
  $('campo-especie').classList.toggle('oculto', tipo !== 'encontrado');
}

function initMapaAlerta() {
  if (state.mapaAlerta) return;

  const mapa = L.map('mapa-alerta').setView(state.centroBusca, 13);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap',
  }).addTo(mapa);

  mapa.on('click', (e) => {
    const { lat, lng } = e.latlng;

    // GeoJSON usa [longitude, latitude].
    state.localizacao = { type: 'Point', coordinates: [lng, lat] };

    if (state.marcadorAlerta) {
      state.marcadorAlerta.setLatLng(e.latlng);
    } else {
      state.marcadorAlerta = L.marker(e.latlng).addTo(mapa);
    }

    $('coords-alerta').textContent = `Localização selecionada: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  });

  state.mapaAlerta = mapa;
}

async function criarAlerta(evento) {
  evento.preventDefault();

  const tipo = $('alerta-tipo').value;
  const descricao = $('alerta-descricao').value.trim();
  const msg = $('msg-alerta');

  msg.className = 'mensagem';
  msg.textContent = '';

  if (!state.localizacao) {
    msg.classList.add('erro');
    msg.textContent = 'Clique no mapa para marcar a localização.';
    return;
  }

  const body = {
    tipo,
    tutorId: state.tutor._id,
    descricao,
    localizacao: state.localizacao,
  };

  if (tipo === 'perdido') {
    const animalId = $('alerta-animal').value;
    if (!animalId) {
      msg.classList.add('erro');
      msg.textContent = 'Cadastre um animal antes de registrar um alerta de perdido.';
      return;
    }
    body.animalId = animalId;
  } else {
    body.especie = $('alerta-especie').value || null;
  }

  try {
    const resposta = await api('/alertas', {
      method: 'POST',
      body: JSON.stringify(body),
    });

    const notificacoes = resposta.meta && resposta.meta.notificacoes;

    msg.classList.add('ok');
    msg.textContent = notificacoes
      ? `Alerta criado! ${notificacoes.notificacoesCriadas} notificação(ões) gerada(s) para tutores próximos.`
      : 'Alerta criado com sucesso!';

    // Limpa o formulário e o ponto do mapa.
    $('form-alerta').reset();
    state.localizacao = null;

    if (state.marcadorAlerta) {
      state.mapaAlerta.removeLayer(state.marcadorAlerta);
      state.marcadorAlerta = null;
    }

    $('coords-alerta').textContent = 'Nenhum ponto selecionado.';
    atualizarCamposTipo();

    await carregarNotificacoes();
    await carregarHistorico();
  } catch (e) {
    msg.classList.add('erro');
    msg.textContent = e.message;
  }
}

// ---------------------------------------------------------------------------
// Mapa e busca geoespacial
// ---------------------------------------------------------------------------
function initMapaBusca() {
  if (state.mapaBusca) return;

  const mapa = L.map('mapa-busca').setView(state.centroBusca, 13);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap',
  }).addTo(mapa);

  mapa.on('click', (e) => {
    state.centroBusca = [e.latlng.lat, e.latlng.lng];

    if (state.marcadorBusca) {
      state.marcadorBusca.setLatLng(e.latlng);
    } else {
      state.marcadorBusca = L.marker(e.latlng).addTo(mapa);
    }

    buscarAlertas();
  });

  state.mapaBusca = mapa;
}

async function buscarAlertas() {
  if (!state.mapaBusca) return;

  const raioKm = Number($('busca-raio').value) || 5;
  const raio = raioKm * 1000;
  const tipo = $('busca-tipo').value;
  const especie = $('busca-especie').value;
  const [lat, lng] = state.centroBusca;

  // Limpa resultados antigos do mapa.
  state.marcadoresResultados.forEach((m) => state.mapaBusca.removeLayer(m));
  state.marcadoresResultados = [];

  if (state.circuloBusca) state.mapaBusca.removeLayer(state.circuloBusca);

  state.circuloBusca = L.circle(state.centroBusca, {
    radius: raio,
    color: '#0f766e',
    fillColor: '#0f766e',
    fillOpacity: 0.08,
  }).addTo(state.mapaBusca);

  try {
    const params = new URLSearchParams({ lat, lng, raio });
    if (tipo) params.set('tipo', tipo);
    if (especie) params.set('especie', especie);

    const { dados, meta } = await api(`/alertas/busca?${params.toString()}`);

    $('meta-busca').textContent = `Raio: ${raioKm} km · ${meta.total} resultado(s) · ${meta.tempoMs} ms`;
    renderResultados(dados);

    dados.forEach((a) => {
      const coords = a.localizacaoAproximada && a.localizacaoAproximada.coordinates;
      if (!coords) return;

      const marcador = L.marker([coords[1], coords[0]]).addTo(state.mapaBusca);

      marcador.bindPopup(
        `<strong>${a.tipo === 'perdido' ? 'Perdido' : 'Encontrado'}</strong><br>` +
          `${a.especie || 'sem espécie'}<br>` +
          `${fmtDist(a.distanciaMetros)}`
      );

      state.marcadoresResultados.push(marcador);
    });
  } catch (e) {
    $('meta-busca').textContent = 'Erro na busca: ' + e.message;
  }
}

function renderResultados(dados) {
  const container = $('resultados-busca');

  container.innerHTML = dados.length
    ? dados
        .map(
          (a) => `
          <div class="item">
            <h4>${a.tipo === 'perdido' ? '🐕 Perdido' : '🔎 Encontrado'} — ${a.especie || 'sem espécie'}</h4>
            <p><span class="status ${a.status}">${rotuloStatus(a.status)}</span></p>
            <p>${a.descricao || 'Sem descrição.'}</p>
            <p><strong>Distância:</strong> ${fmtDist(a.distanciaMetros)}</p>
            <div class="acoes">
              <button class="secundario" data-id="${a._id}">Ver detalhe</button>
            </div>
          </div>
        `
        )
        .join('')
    : '<p>Nenhum alerta encontrado neste raio.</p>';

  container.querySelectorAll('button[data-id]').forEach((b) => {
    b.addEventListener('click', () => abrirDetalhe(b.dataset.id));
  });
}

// ---------------------------------------------------------------------------
// Detalhe do alerta, timeline e status
// ---------------------------------------------------------------------------
async function abrirDetalhe(id) {
  try {
    const { dados } = await api(`/alertas/${id}`);
    state.alertaAtual = dados;
    renderDetalhe(dados);
    mostrarDetalhe();
  } catch (e) {
    alert(e.message);
  }
}

function renderDetalhe(a) {
  const coords =
    (a.localizacaoAproximada && a.localizacaoAproximada.coordinates) ||
    (a.localizacao && a.localizacao.coordinates);

  const fotos = (a.fotos || [])
    .map((url) => `<img src="${url}" alt="Foto do alerta" style="max-width:100%;border-radius:10px;margin-top:8px" />`)
    .join('');

  $('conteudo-detalhe').innerHTML = `
    <h3>${a.tipo === 'perdido' ? '🐕 Animal perdido' : '🔎 Animal encontrado'} — ${a.especie || 'espécie não informada'}</h3>
    <p><span class="status ${a.status}">${rotuloStatus(a.status)}</span></p>
    <p>${a.descricao || 'Sem descrição.'}</p>
    <p><strong>Localização aproximada:</strong> ${
      coords ? `${coords[1].toFixed(5)}, ${coords[0].toFixed(5)}` : 'não informada'
    }</p>
    <p><strong>Criado em:</strong> ${fmtData(a.criadoEm)}</p>
    ${fotos}
  `;

  const timeline = a.timeline || [];

  $('timeline').innerHTML = timeline.length
    ? timeline
        .map(
          (ev) => `
          <div class="evento">
            <div class="tipo">${ev.tipo}${ev.de ? ` · ${rotuloStatus(ev.de)} → ${rotuloStatus(ev.para)}` : ''}</div>
            <div class="data">${fmtData(ev.criadoEm)}</div>
            <p class="texto">${ev.texto || ''}</p>
            ${
              ev.fotoUrl
                ? `<img src="${ev.fotoUrl}" alt="Foto do evento" style="max-width:100%;border-radius:8px;margin-top:6px" />`
                : ''
            }
          </div>
        `
        )
        .join('')
    : '<p>Sem eventos.</p>';

  const transicoes = {
    ativo: ['em_atendimento', 'resolvido', 'cancelado'],
    em_atendimento: ['resolvido', 'cancelado'],
    resolvido: [],
    cancelado: [],
  };

  const botoes = transicoes[a.status] || [];

  $('botoes-status').innerHTML = botoes.length
    ? botoes
        .map(
          (s) =>
            `<button data-status="${s}">${rotuloStatus(s)}</button>`
        )
        .join('')
    : '<p>Este alerta está encerrado.</p>';

  document.querySelectorAll('#botoes-status button[data-status]').forEach((b) => {
    b.addEventListener('click', () => mudarStatus(b.dataset.status));
  });
}

async function mudarStatus(status) {
  if (!state.alertaAtual) return;

  try {
    await api(`/alertas/${state.alertaAtual._id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        tutorId: state.tutor._id,
        observacao: `Status alterado para ${rotuloStatus(status)}`,
      }),
    });

    await abrirDetalhe(state.alertaAtual._id);
    await carregarHistorico();
    await carregarNotificacoes();
  } catch (e) {
    alert(e.message);
  }
}

async function comentar(evento) {
  evento.preventDefault();

  if (!state.alertaAtual) return;

  const texto = $('comentario-texto').value.trim();
  if (!texto) return;

  try {
    await api(`/alertas/${state.alertaAtual._id}/eventos`, {
      method: 'POST',
      body: JSON.stringify({
        tipo: 'comentario',
        texto,
        tutorId: state.tutor._id,
      }),
    });

    $('comentario-texto').value = '';
    await abrirDetalhe(state.alertaAtual._id);
  } catch (e) {
    alert(e.message);
  }
}

// ---------------------------------------------------------------------------
// Histórico
// ---------------------------------------------------------------------------
async function carregarHistorico() {
  if (!state.tutor) return;

  try {
    const { dados } = await api(`/alertas/historico?tutorId=${state.tutor._id}`);
    const container = $('lista-historico');

    container.innerHTML = dados.length
      ? dados
          .map(
            (a) => `
            <div class="item">
              <h4>${a.tipo === 'perdido' ? '🐕 Perdido' : '🔎 Encontrado'} — ${a.especie || 'sem espécie'}</h4>
              <p><span class="status ${a.status}">${rotuloStatus(a.status)}</span></p>
              <p>${a.descricao || 'Sem descrição.'}</p>
              <p>${fmtData(a.criadoEm)}</p>
              <div class="acoes">
                <button class="secundario" data-id="${a._id}">Ver detalhe</button>
              </div>
            </div>
          `
          )
          .join('')
      : '<p>Nenhum alerta no histórico.</p>';

    container.querySelectorAll('button[data-id]').forEach((b) => {
      b.addEventListener('click', () => abrirDetalhe(b.dataset.id));
    });
  } catch (e) {
    console.error(e);
  }
}

// ---------------------------------------------------------------------------
// Notificações
// ---------------------------------------------------------------------------
async function carregarNotificacoes() {
  if (!state.tutor) return;

  try {
    const { dados, meta } = await api(`/notificacoes?tutorId=${state.tutor._id}`);

    $('badge-notificacoes').textContent = (meta && meta.naoLidas) || 0;

    const container = $('lista-notificacoes');

    container.innerHTML = dados.length
      ? dados
          .map(
            (n) => `
            <div class="item">
              <h4>🔔 Possível correspondência</h4>
              <p><strong>Espécie:</strong> ${n.especie || 'não informada'}</p>
              <p><strong>Distância:</strong> ${fmtDist(n.distanciaMetros)}</p>
              <p><span class="status ${n.status === 'lida' ? 'resolvido' : 'ativo'}">${rotuloStatus(n.status)}</span></p>
              <p>${fmtData(n.criadaEm)}</p>
              <div class="acoes">
                <button class="secundario" data-alerta="${n.alertaEncontradoId}">Ver alerta encontrado</button>
                ${
                  n.status === 'nao_lida'
                    ? `<button class="primario" data-lida="${n._id}">Marcar como lida</button>`
                    : ''
                }
              </div>
            </div>
          `
          )
          .join('')
      : '<p>Nenhuma notificação.</p>';

    container.querySelectorAll('button[data-alerta]').forEach((b) => {
      b.addEventListener('click', () => abrirDetalhe(b.dataset.alerta));
    });

    container.querySelectorAll('button[data-lida]').forEach((b) => {
      b.addEventListener('click', () => marcarLida(b.dataset.lida));
    });
  } catch (e) {
    console.error(e);
  }
}

async function marcarLida(id) {
  try {
    await api(`/notificacoes/${id}/lida`, { method: 'PATCH' });
    await carregarNotificacoes();
  } catch (e) {
    alert(e.message);
  }
}

// ---------------------------------------------------------------------------
// Inicialização
// ---------------------------------------------------------------------------
function init() {
  carregarTutores();

  $('btn-login').addEventListener('click', entrar);
  $('btn-sair').addEventListener('click', sair);
  $('form-animal').addEventListener('submit', criarAnimal);
  $('form-alerta').addEventListener('submit', criarAlerta);
  $('alerta-tipo').addEventListener('change', atualizarCamposTipo);
  $('btn-buscar').addEventListener('click', buscarAlertas);
  $('form-comentario').addEventListener('submit', comentar);
  $('btn-voltar').addEventListener('click', () => mostrarTab(state.ultimaTab || 'mapa'));

  document.querySelectorAll('#tabs button').forEach((btn) => {
    btn.addEventListener('click', () => mostrarTab(btn.dataset.tab));
  });

  atualizarCamposTipo();
}

document.addEventListener('DOMContentLoaded', init);
