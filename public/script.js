const SERVER_URL =
  window.location.protocol.startsWith('http')
    ? window.location.origin
    : 'http://192.168.0.39:3000';

const socket = io(SERVER_URL);
const API_URL = SERVER_URL;

let multiplicadorAtual = 1;
let apostado = false;
let saldo = 1000;
let nome = '';
let historico = [];
let podeApostar = false;
let podeSacar = false;
let pontos = [];

const canvas = document.getElementById('canvasGrafico');
const ctx = canvas.getContext('2d');

function ajustarCanvas(){
  canvas.width = canvas.offsetWidth;
  canvas.height = canvas.offsetHeight;
}

window.addEventListener('resize', ajustarCanvas);
ajustarCanvas();

function limparCanvas(){
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  pontos = [];
}

function desenharGraficoCanvas(multiplicador){

  const larguraMax = canvas.width * 0.82;
  const alturaMax = canvas.height * 0.62;

  const progresso = Math.min((multiplicador - 1) / 8, 1);

  const x = 40 + progresso * larguraMax;
  const y = canvas.height - 95 - Math.pow(progresso, 1.8) * alturaMax;

  pontos.push({x, y});

  if(pontos.length > 220){
    pontos.shift();
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.beginPath();

  pontos.forEach((ponto, index)=>{
    if(index === 0){
      ctx.moveTo(ponto.x, ponto.y);
    }else{
      ctx.lineTo(ponto.x, ponto.y);
    }
  });

  ctx.lineWidth = 6;
  ctx.strokeStyle = '#00ff88';
  ctx.shadowColor = '#00ff88';
  ctx.shadowBlur = 25;
  ctx.stroke();

  ctx.beginPath();

  pontos.forEach((ponto, index)=>{
    if(index === 0){
      ctx.moveTo(ponto.x, ponto.y);
    }else{
      ctx.lineTo(ponto.x, ponto.y);
    }
  });

  ctx.lineWidth = 2;
  ctx.strokeStyle = '#00d9ff';
  ctx.shadowColor = '#00d9ff';
  ctx.shadowBlur = 15;
  ctx.stroke();

  const ultimo = pontos[pontos.length - 1];

  if(ultimo){
    for(let i = 0; i < 12; i++){
      ctx.beginPath();
      ctx.arc(
        ultimo.x - Math.random() * 35,
        ultimo.y + Math.random() * 30 - 15,
        Math.random() * 3 + 1,
        0,
        Math.PI * 2
      );

      ctx.fillStyle = 'rgba(0,255,136,0.8)';
      ctx.shadowColor = '#00ff88';
      ctx.shadowBlur = 15;
      ctx.fill();
    }
  }

  return {x, y};
}

function criarAviso(){
  let aviso = document.getElementById('avisoFase');

  if(!aviso){
    aviso = document.createElement('div');
    aviso.id = 'avisoFase';
    aviso.className = 'contadorAposta';
    document.getElementById('grafico').appendChild(aviso);
  }

  return aviso;
}

function mostrarMensagem(texto){
  const aviso = criarAviso();

  aviso.style.display = 'block';
  aviso.innerText = texto;

  setTimeout(() => {
    aviso.style.display = 'none';
  }, 2000);
}

window.entrar = async function(){

  nome = document.getElementById('nomeJogador').value.trim();

  if(nome === ''){
    mostrarMensagem('Digite seu nome');
    return;
  }

  localStorage.setItem('jogadorNome', nome);

  const resposta = await fetch(`${API_URL}/api/jogador/${nome}`);
  const jogador = await resposta.json();

  saldo = jogador.saldo;

  document.getElementById('loginTela').style.display = 'none';
  document.getElementById('jogo').style.display = 'block';
  document.getElementById('nomeTela').innerText = nome;

  atualizarSaldo();
  carregarRankingGeral();
}

function atualizarSaldo(){
  document.getElementById('saldo').innerText = saldo.toFixed(2);
  salvarSaldoServidor();
}

async function salvarSaldoServidor(){

  if(!nome) return;

  await fetch(`${API_URL}/api/jogador/${nome}/saldo`, {
    method:'POST',
    headers:{
      'Content-Type':'application/json'
    },
    body:JSON.stringify({
      saldo: saldo
    })
  });

  carregarRankingGeral();
}

async function carregarRankingGeral(){

  try{

    const resposta = await fetch(`${API_URL}/api/ranking`);
    const lista = await resposta.json();

    let html = '';

    lista.slice(0, 5).forEach((jogador, index) => {
      html += `
        <div class="rankingItem">
          ${index + 1}º 👤 ${jogador.nome}<br>
          💰 R$ ${jogador.saldo.toFixed(2)}
        </div>
      `;
    });

    const area = document.getElementById('rankingLista');

    if(area){
      area.innerHTML = html;
    }

  }catch(e){
    console.log('Erro ao carregar ranking geral');
  }
}

function atualizarHistorico(valor){

  historico.unshift(valor.toFixed(2) + 'x');

  if(historico.length > 8){
    historico.pop();
  }

  let html = '';

  historico.forEach((item)=>{
    html += `
      <div class="histItem">
        💥 ${item}
      </div>
    `;
  });

  const area = document.getElementById('historico');

  if(area){
    area.innerHTML = html;
  }
}

function iniciarTelaApostas(tempo){

  podeApostar = true;
  podeSacar = false;
  apostado = false;

  limparCanvas();

  const texto = document.getElementById('multiplicador');
  const aviao = document.getElementById('aviao');
  const explosao = document.getElementById('explosao');
  const aviso = criarAviso();

  texto.innerText = '1.00x';
  texto.style.color = '#00ff88';

  aviao.style.left = '0px';
  aviao.style.bottom = '70px';
  aviao.classList.remove('aviaoCrash');
  aviao.style.display = 'block';

  explosao.style.display = 'none';

  aviso.style.display = 'block';
  aviso.innerText = '⏳ Aposte agora: ' + tempo + 's';
}

socket.on('faseAtual', (dados) => {
  if(dados.fase === 'apostas'){
    iniciarTelaApostas(dados.tempoAposta);
  }
});

socket.on('faseApostas', (tempo) => {
  iniciarTelaApostas(tempo);
});

socket.on('contadorApostas', (tempo) => {
  const aviso = criarAviso();
  aviso.innerText = '⏳ Aposte agora: ' + tempo + 's';
});

socket.on('decolar', () => {

  podeApostar = false;
  podeSacar = true;

  const aviso = criarAviso();

  aviso.innerText = '✈️ DECOLOU!';

  setTimeout(() => {
    aviso.style.display = 'none';
  }, 1000);
});

socket.on('update', (multiplicador) => {

  multiplicadorAtual = multiplicador;

  const texto = document.getElementById('multiplicador');
  const aviao = document.getElementById('aviao');

  texto.innerText = multiplicador.toFixed(2) + 'x';

  const posicao = desenharGraficoCanvas(multiplicador);

  if(posicao){
    aviao.style.left = (posicao.x - 20) + 'px';
    aviao.style.bottom = (canvas.height - posicao.y - 20) + 'px';
  }

  let auto = parseFloat(document.getElementById('autoCash').value);

  if(auto && apostado && podeSacar && multiplicadorAtual >= auto){
    sacar();
  }
});

socket.on('crash', () => {

  podeApostar = false;
  podeSacar = false;

  const texto = document.getElementById('multiplicador');
  const aviao = document.getElementById('aviao');
  const explosao = document.getElementById('explosao');

  texto.style.color = '#ff3b3b';

  explosao.style.left = aviao.style.left;
  explosao.style.bottom = aviao.style.bottom;
  explosao.style.display = 'block';

  aviao.classList.add('aviaoCrash');

  atualizarHistorico(multiplicadorAtual);
});

window.apostar = function(){

  if(!podeApostar){
    mostrarMensagem('As apostas fecharam! Espere a próxima rodada.');
    return;
  }

  if(apostado){
    mostrarMensagem('Você já apostou nesta rodada.');
    return;
  }

  let valor = parseFloat(document.getElementById('aposta').value);

  if(!valor || valor <= 0){
    mostrarMensagem('Aposta inválida');
    return;
  }

  if(valor > saldo){
    mostrarMensagem('Saldo insuficiente');
    return;
  }

  saldo -= valor;

  atualizarSaldo();

  socket.emit('apostar', valor);

  apostado = true;

  mostrarMensagem('✅ Aposta feita! Aguarde o avião decolar.');
}

window.sacar = function(){

  if(!podeSacar){
    mostrarMensagem('Você só pode sacar depois que o avião decolar.');
    return;
  }

  if(!apostado){
    mostrarMensagem('Você não tem aposta ativa.');
    return;
  }

  let valor = parseFloat(document.getElementById('aposta').value);

  let ganho = valor * multiplicadorAtual;

  saldo += ganho;

  atualizarSaldo();

  socket.emit('sacar', multiplicadorAtual);

  apostado = false;

  mostrarMensagem('💰 Você ganhou R$ ' + ganho.toFixed(2));
}