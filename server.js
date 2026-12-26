const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(express.static('public'));
app.use(express.json());

const arquivoRanking = path.join(__dirname, 'ranking.json');

let jogadores = carregarRanking();

function carregarRanking(){
  try{
    if(fs.existsSync(arquivoRanking)){
      return JSON.parse(fs.readFileSync(arquivoRanking, 'utf8'));
    }
  }catch(e){
    console.log('Erro ao carregar ranking');
  }

  return {};
}

function salvarRanking(){
  fs.writeFileSync(arquivoRanking, JSON.stringify(jogadores, null, 2));
}

app.get('/api/jogador/:nome', (req, res) => {
  const nome = req.params.nome;

  if(!jogadores[nome]){
    jogadores[nome] = {
      nome: nome,
      saldo: 1000
    };

    salvarRanking();
  }

  res.json(jogadores[nome]);
});

app.post('/api/jogador/:nome/saldo', (req, res) => {
  const nome = req.params.nome;
  const saldo = Number(req.body.saldo);

  if(!jogadores[nome]){
    jogadores[nome] = {
      nome: nome,
      saldo: 1000
    };
  }

  jogadores[nome].saldo = saldo;

  salvarRanking();

  res.json({
    ok: true,
    jogador: jogadores[nome]
  });
});

app.get('/api/ranking', (req, res) => {
  const lista = Object.values(jogadores)
    .sort((a, b) => b.saldo - a.saldo);

  res.json(lista);
});

let multiplicador = 1;
let crashPoint = 1;
let fase = 'apostas';
let tempoAposta = 10;

function gerarCrash(){

  let r = Math.random();

  let crash = 1 / (1 - r);

  if(Math.random() < 0.45){
    crash = 1 + Math.random() * 1.4;
  }

  return Math.max(1.02, Math.min(15, crash));
}

function iniciarApostas(){
  fase = 'apostas';
  multiplicador = 1;
  tempoAposta = 10;
  crashPoint = gerarCrash();

  io.emit('faseApostas', tempoAposta);

  const contador = setInterval(() => {
    tempoAposta--;

    io.emit('contadorApostas', tempoAposta);

    if(tempoAposta <= 0){
      clearInterval(contador);
      iniciarVoo();
    }
  }, 1000);
}

function iniciarVoo(){
  fase = 'voando';
  multiplicador = 1;

  io.emit('decolar');

  const intervalo = setInterval(() => {
    multiplicador += 0.03;

    io.emit('update', multiplicador);

    if(multiplicador >= crashPoint){
      clearInterval(intervalo);

      fase = 'crash';

      io.emit('crash', multiplicador);

      setTimeout(iniciarApostas, 4000);
    }
  }, 100);
}

require('./golf-salas')(io);

io.on('connection', (socket) => {

  console.log('Jogador conectado');

  socket.emit('faseAtual', {
    fase,
    tempoAposta,
    multiplicador
  });

  socket.on('apostar', (valor) => {
    if(fase !== 'apostas') return;
    console.log('Aposta:', valor);
  });

  socket.on('sacar', (multi) => {
    if(fase !== 'voando') return;
    console.log('Sacou em:', multi);
  });

});

server.listen(3000, '0.0.0.0', () => {
  console.log('Servidor rodando na porta 3000');
});

iniciarApostas();