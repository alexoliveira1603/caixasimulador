// Configuração inicial
let config = { nome: 'megasena', qtd: 6, min: 1, max: 60 };
let html5QrCode = null;

const configsModalidades = {
    megasena: { nome: 'megasena', titulo: 'Mega-Sena', qtd: 6, min: 1, max: 60 },
    lotofacil: { nome: 'lotofacil', titulo: 'Lotofácil', qtd: 15, min: 1, max: 25 },
    quina: { nome: 'quina', titulo: 'Quina', qtd: 5, min: 1, max: 80 },
    lotomania: { nome: 'lotomania', titulo: 'Lotomania', qtd: 50, min: 0, max: 99 }
};

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    mudarLoteria('megasena', 6, 1, 60);
});

// Alternar loteria
function mudarLoteria(nome, qtd, min, max) {
    config = { nome, qtd, min, max };

    document.getElementById('btn-mega').classList.toggle('active', nome === 'megasena');
    document.getElementById('btn-loto').classList.toggle('active', nome === 'lotofacil');
    document.getElementById('btn-quina').classList.toggle('active', nome === 'quina');
    document.getElementById('btn-lotomania').classList.toggle('active', nome === 'lotomania');

    document.getElementById('titulo-aposta').innerText =
        `Sua Aposta (${configsModalidades[nome].titulo})`;

    const container = document.getElementById('campos-aposta');
    container.innerHTML = '';

    for (let i = 0; i < qtd; i++) {
        container.innerHTML += `<input type="number" min="${min}" max="${max}" class="input-loteria" placeholder="00">`;
    }

    document.getElementById('resultado').innerHTML =
        '<p>Selecione os números e clique em conferir.</p>';

    fecharGeradorQR();
    carregarFavoritos();
}

// 📲 GERADOR DE QR CODE DA APOSTA
function gerarQRCodeAposta() {
    if (typeof QRCode === 'undefined') {
        return alert("Biblioteca de geração de QR Code não carregada. Verifique sua conexão.");
    }

    const inputs = document.querySelectorAll('.input-loteria');
    const minhaAposta = Array.from(inputs)
        .map(i => parseInt(i.value))
        .filter(n => !isNaN(n) && n >= config.min && n <= config.max);

    const apostaUnica = [...new Set(minhaAposta)].sort((a, b) => a - b);

    if (apostaUnica.length < config.qtd) {
        return alert(`Preencha todos os ${config.qtd} números diferentes antes de gerar o QR Code!`);
    }

    pararScannerQR();

    const inputConcurso = document.getElementById('input-concurso');
    const concurso = inputConcurso && inputConcurso.value ? parseInt(inputConcurso.value) : null;

    const payload = {
        jogo: config.nome,
        dezenas: apostaUnica
    };
    if (concurso) {
        payload.concurso = concurso;
    }

    const textoQR = JSON.stringify(payload);
    const canvasDiv = document.getElementById('qrcode-canvas');
    canvasDiv.innerHTML = '';

    new QRCode(canvasDiv, {
        text: textoQR,
        width: 200,
        height: 200,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.M
    });

    const infoTexto = `${configsModalidades[config.nome].titulo}` + 
        (concurso ? ` • Concurso ${concurso}` : '') + 
        `<br><strong>${apostaUnica.map(n => n.toString().padStart(2, '0')).join(' - ')}</strong>`;

    document.getElementById('info-qr-gerado').innerHTML = infoTexto;
    document.getElementById('gerador-qr-container').style.display = 'block';
}

function fecharGeradorQR() {
    const container = document.getElementById('gerador-qr-container');
    if (container) container.style.display = 'none';
}

function baixarQRCode() {
    const canvas = document.querySelector('#qrcode-canvas canvas');
    const img = document.querySelector('#qrcode-canvas img');
    let dataUrl = '';

    if (canvas) {
        dataUrl = canvas.toDataURL("image/png");
    } else if (img && img.src) {
        dataUrl = img.src;
    } else {
        return alert("QR Code ainda não gerado.");
    }

    const link = document.createElement('a');
    link.download = `aposta-${config.nome}.png`;
    link.href = dataUrl;
    link.click();
}

// 🖼️ LEITOR DE QR CODE A PARTIR DE IMAGEM DA GALERIA
function abrirSeletorGaleria() {
    pararScannerQR();
    fecharGeradorQR();
    const inputFile = document.getElementById('input-qr-file');
    inputFile.value = ''; // Permite selecionar a mesma imagem novamente se desejar
    inputFile.click();
}

function lerQRCodeDeArquivo(event) {
    const arquivo = event.target.files[0];
    if (!arquivo) return;

    if (typeof Html5Qrcode === 'undefined') {
        return alert("Biblioteca de QR Code não carregada. Verifique sua conexão com a internet.");
    }

    const html5QrFile = new Html5Qrcode("reader-file-hidden");

    html5QrFile.scanFile(arquivo, true)
        .then(decodedText => {
            html5QrFile.clear();
            processarDadosQRCode(decodedText);
        })
        .catch(err => {
            html5QrFile.clear();
            alert("Não foi possível identificar um QR Code válido nesta imagem. Certifique-se de que o código está nítido e sem cortes.");
        });
}

// 📷 LEITOR DE QR CODE COM CÂMERA
function alternarScannerQR() {
    const container = document.getElementById('leitor-qr-container');
    if (container.style.display === 'none') {
        fecharGeradorQR();
        iniciarScannerQR();
    } else {
        pararScannerQR();
    }
}

function iniciarScannerQR() {
    if (typeof Html5Qrcode === 'undefined') {
        return alert("Biblioteca de QR Code não carregada. Verifique sua conexão com a internet.");
    }

    const container = document.getElementById('leitor-qr-container');
    container.style.display = 'block';

    html5QrCode = new Html5Qrcode("reader");

    html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
            pararScannerQR();
            processarDadosQRCode(decodedText);
        },
        (errorMessage) => {}
    ).catch((err) => {
        alert("Não foi possível acessar a câmera. Verifique as permissões do navegador ou use o botão 'Ler da Galeria'.");
        container.style.display = 'none';
    });
}

function pararScannerQR() {
    const container = document.getElementById('leitor-qr-container');
    if (html5QrCode) {
        html5QrCode.stop().then(() => {
            html5QrCode.clear();
            html5QrCode = null;
            container.style.display = 'none';
        }).catch(() => {
            container.style.display = 'none';
        });
    } else if (container) {
        container.style.display = 'none';
    }
}

function processarDadosQRCode(textoLido) {
    try {
        let dezenas = [];
        let modalidadeDetectada = null;
        let concursoDetectado = null;

        if (textoLido.trim().startsWith('{')) {
            const dados = JSON.parse(textoLido);
            if (dados.jogo && configsModalidades[dados.jogo.toLowerCase()]) {
                modalidadeDetectada = dados.jogo.toLowerCase();
            }
            if (dados.concurso) {
                concursoDetectado = parseInt(dados.concurso);
            }
            if (Array.isArray(dados.dezenas)) {
                dezenas = dados.dezenas.map(n => parseInt(n));
            }
        } else {
            const numerosExtraidos = textoLido.match(/\d+/g);
            if (numerosExtraidos) {
                dezenas = numerosExtraidos.map(n => parseInt(n));
            }
        }

        if (modalidadeDetectada && modalidadeDetectada !== config.nome) {
            const m = configsModalidades[modalidadeDetectada];
            mudarLoteria(m.nome, m.qtd, m.min, m.max);
        }

        if (concursoDetectado) {
            document.getElementById('input-concurso').value = concursoDetectado;
        }

        const dezenasValidas = [...new Set(dezenas)]
            .filter(n => !isNaN(n) && n >= config.min && n <= config.max)
            .slice(0, config.qtd);

        if (dezenasValidas.length === 0) {
            return alert(`QR Code lido (${textoLido}), mas nenhum número válido foi encontrado para ${configsModalidades[config.nome].titulo}.`);
        }

        const inputs = document.querySelectorAll('.input-loteria');
        inputs.forEach(inp => inp.value = '');
        dezenasValidas.sort((a, b) => a - b).forEach((n, i) => {
            if (inputs[i]) inputs[i].value = n;
        });

        if (dezenasValidas.length === config.qtd) {
            conferirAposta();
        } else {
            alert(`Foram preenchidos ${dezenasValidas.length} números a partir do QR Code. Complete os demais para conferir.`);
        }

    } catch (e) {
        alert("Formato de QR Code inválido: " + textoLido);
    }
}

// Gerar números aleatórios
function gerarAleatorio() {
    let nums = [];
    const totalNumeros = config.max - config.min + 1;

    while (nums.length < config.qtd) {
        let n = Math.floor(Math.random() * totalNumeros) + config.min;
        if (!nums.includes(n)) nums.push(n);
    }

    const inputs = document.querySelectorAll('.input-loteria');
    nums.sort((a, b) => a - b).forEach((n, i) => {
        inputs[i].value = n;
    });
}

// Formatar moeda BRL
function formatarMoeda(valor) {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Extrair valor exato do prêmio direto do JSON da API
function obterPremioDaAPI(loteria, qtdAcertos, dataAPI) {
    let faixaAlvo = null;

    if (loteria === 'megasena') {
        if (qtdAcertos === 6) faixaAlvo = 1;
        if (qtdAcertos === 5) faixaAlvo = 2;
        if (qtdAcertos === 4) faixaAlvo = 3;
    } else if (loteria === 'lotofacil') {
        if (qtdAcertos === 15) faixaAlvo = 1;
        if (qtdAcertos === 14) faixaAlvo = 2;
        if (qtdAcertos === 13) faixaAlvo = 3;
        if (qtdAcertos === 12) faixaAlvo = 4;
        if (qtdAcertos === 11) faixaAlvo = 5;
    } else if (loteria === 'quina') {
        if (qtdAcertos === 5) faixaAlvo = 1;
        if (qtdAcertos === 4) faixaAlvo = 2;
        if (qtdAcertos === 3) faixaAlvo = 3;
        if (qtdAcertos === 2) faixaAlvo = 4;
    } else if (loteria === 'lotomania') {
        if (qtdAcertos === 20) faixaAlvo = 1;
        if (qtdAcertos === 19) faixaAlvo = 2;
        if (qtdAcertos === 18) faixaAlvo = 3;
        if (qtdAcertos === 17) faixaAlvo = 4;
        if (qtdAcertos === 16) faixaAlvo = 5;
        if (qtdAcertos === 15) faixaAlvo = 6;
        if (qtdAcertos === 0) faixaAlvo = 7;
    }

    if (!faixaAlvo) {
        return { premiado: false, texto: "❌ Não premiada", valor: 0 };
    }

    const listaRateio = dataAPI.listaRateioPremio || dataAPI.premiacoes || [];
    const infoFaixa = listaRateio.find(item => item.faixa === faixaAlvo);

    let valorPremio = 0;
    let descricaoFaixa = `${qtdAcertos} acertos`;

    if (infoFaixa) {
        valorPremio = infoFaixa.valorPremio || infoFaixa.premio || 0;
        descricaoFaixa = infoFaixa.descricaoFaixa || descricaoFaixa;
    }

    if (valorPremio === 0 && faixaAlvo === 1 && dataAPI.valorAcumuladoProximoConcurso) {
        valorPremio = dataAPI.valorAcumuladoProximoConcurso;
        return {
            premiado: true,
            texto: `🏆 PREMIADA! (${descricaoFaixa}) — Estimativa acumulada: ${formatarMoeda(valorPremio)}`,
            valor: valorPremio
        };
    }

    return {
        premiado: true,
        texto: `🎉 PREMIADA! (${descricaoFaixa}) — Prêmio: ${formatarMoeda(valorPremio)}`,
        valor: valorPremio
    };
}

// 🔥 FUNÇÃO PRINCIPAL ATUALIZADA
async function conferirAposta() {
    const inputs = document.querySelectorAll('.input-loteria');
    const minhaAposta = Array.from(inputs)
        .map(i => parseInt(i.value))
        .filter(n => !isNaN(n) && n >= config.min && n <= config.max);

    const apostaUnica = [...new Set(minhaAposta)];
    if (apostaUnica.length < config.qtd) {
        return alert(`Preencha os ${config.qtd} números diferentes (entre ${config.min} e ${config.max})!`);
    }

    const inputConcurso = document.getElementById('input-concurso');
    const concursoEspecifico = inputConcurso && inputConcurso.value ? parseInt(inputConcurso.value) : null;

    const resDiv = document.getElementById('resultado');
    resDiv.innerHTML = concursoEspecifico 
        ? `Buscando concurso ${concursoEspecifico} (${configsModalidades[config.nome].titulo})...` 
        : `Buscando últimos 10 concursos (${configsModalidades[config.nome].titulo})...`;

    const urls = [
        `https://loteriascaixa-api.herokuapp.com/api/${config.nome}`,
        `https://servicebus2.caixa.gov.br/portaldeloterias/api/${config.nome}`
    ];

    let resultados = [];
    let totalAcertos = 0;
    let totalGanho = 0;
    let frequencia = {};

    async function buscarDadosConcurso(endpoint) {
        for (let url of urls) {
            try {
                const resp = await fetch(`${url}/${endpoint}`);
                if (resp.ok) return await resp.json();
            } catch (e) {}
        }
        return null;
    }

    try {
        let listaConcursosParaBuscar = [];

        if (concursoEspecifico) {
            listaConcursosParaBuscar.push(concursoEspecifico);
        } else {
            const ultimoData = await buscarDadosConcurso('latest');
            if (!ultimoData) throw new Error("Erro API");
            const ultimoConcurso = ultimoData.concurso || ultimoData.numero;

            for (let i = 0; i < 10; i++) {
                listaConcursosParaBuscar.push(ultimoConcurso - i);
            }
        }

        for (let numConcurso of listaConcursosParaBuscar) {
            const data = await buscarDadosConcurso(numConcurso);
            if (!data) continue;

            let dezenas = [];
            if (data.dezenas) {
                dezenas = data.dezenas.map(n => parseInt(n));
            } else if (data.listaDezenas) {
                dezenas = data.listaDezenas.map(n => parseInt(n));
            }

            const acertos = dezenas.filter(n => apostaUnica.includes(n));
            totalAcertos += acertos.length;

            dezenas.forEach(n => {
                frequencia[n] = (frequencia[n] || 0) + 1;
            });

            const infoPremio = obterPremioDaAPI(config.nome, acertos.length, data);
            totalGanho += infoPremio.valor;

            resultados.push({
                concurso: data.concurso || data.numero,
                data: data.data || data.dataApuracao,
                dezenas,
                qtdAcertos: acertos.length,
                infoPremio
            });
        }

        if (resultados.length === 0) {
            resDiv.innerHTML = "<b style='color:red'>Concurso não encontrado. Verifique o número digitado.</b>";
            return;
        }

        let tituloResultado = concursoEspecifico 
            ? `<h3>Resultado do Concurso ${concursoEspecifico} (${configsModalidades[config.nome].titulo})</h3>` 
            : `<h3>Últimos 10 concursos (${configsModalidades[config.nome].titulo})</h3>`;

        let html = tituloResultado;

        resultados.forEach(r => {
            const bolasConcurso = r.dezenas.map(n => {
                const classeAcerto = apostaUnica.includes(n) ? 'acerto' : '';
                return `<span class="bola ${classeAcerto}">${n.toString().padStart(2, '0')}</span>`;
            }).join('');

            const corStatus = r.infoPremio.premiado ? '#209869' : '#666';

            html += `
                <div style="border-bottom: 1px solid #eee; padding: 15px 0;">
                    <strong>Concurso ${r.concurso}</strong> (${r.data})<br>
                    <div style="margin: 8px 0;">${bolasConcurso}</div>
                    👉 Acertos: <b>${r.qtdAcertos}</b><br>
                    <span style="color: ${corStatus}; font-weight: bold; display: inline-block; margin-top: 5px;">
                        ${r.infoPremio.texto}
                    </span>
                </div>
            `;
        });

        html += `<div style="background: #f8f9fa; padding: 15px; border-radius: 10px; margin-top: 15px;">`;
        html += `<h3 style="margin: 0 0 10px 0;">Resumo da Simulação</h3>`;
        html += `<p style="margin: 5px 0;">Total de acertos: <b>${totalAcertos}</b></p>`;
        html += `<p style="margin: 5px 0; font-size: 1.1rem; color: ${totalGanho > 0 ? '#209869' : '#333'};">
                    Valor total ganho: <b>${formatarMoeda(totalGanho)}</b>
                 </p>`;
        html += `</div>`;

        if (!concursoEspecifico) {
            html += `<h4>Números mais frequentes nos 10 jogos:</h4><p>`;
            Object.entries(frequencia)
                .sort((a, b) => b[1] - a[1])
                .forEach(([num, freq]) => {
                    html += `${num.padStart(2, '0')}(${freq}x) `;
                });
            html += `</p>`;
        }

        const dezenasReferencia = resultados[0].dezenas;
        const textoReferencia = concursoEspecifico ? `Concurso ${concursoEspecifico}` : `último concurso`;

        html += `<h4>Sua aposta (comparada ao ${textoReferencia}):</h4><div>`;
        apostaUnica.sort((a, b) => a - b).forEach(n => {
            const classeAcerto = dezenasReferencia.includes(n) ? 'acerto' : '';
            html += `<span class="bola ${classeAcerto}">${n.toString().padStart(2, '0')}</span>`;
        });
        html += `</div>`;

        resDiv.innerHTML = html;

    } catch (erro) {
        resDiv.innerHTML =
            "<b style='color:red'>Erro ao buscar resultados na API. Tente novamente.</b>";
    }
}

// Salvar favorito
function salvarFavorito() {
    const inputs = document.querySelectorAll('.input-loteria');
    const valores = Array.from(inputs)
        .map(i => i.value)
        .filter(v => v !== "");

    if (valores.length < config.qtd) {
        return alert("Preencha todos os campos!");
    }

    const jogoStr = valores
        .sort((a, b) => parseInt(a) - parseInt(b))
        .map(v => v.padStart(2, '0'))
        .join('-');

    let favs = JSON.parse(localStorage.getItem('fav_' + config.nome)) || [];

    if (!favs.includes(jogoStr)) {
        favs.push(jogoStr);
        localStorage.setItem('fav_' + config.nome, JSON.stringify(favs));
        carregarFavoritos();
    } else {
        alert("Já está salvo!");
    }
}

// Carregar favoritos
function carregarFavoritos() {
    const lista = document.getElementById('lista-favoritos');
    const favs = JSON.parse(localStorage.getItem('fav_' + config.nome)) || [];

    if (favs.length === 0) {
        lista.innerHTML = "<p style='color:#999'>Nenhum favorito.</p>";
        return;
    }

    lista.innerHTML = favs.map((j, i) => `
        <div class="favorito-item">
            <span class="favorito-numeros" onclick="carregarJogoParaInputs('${j}')">
                ${j.replace(/-/g, ' ')}
            </span>
            <button class="btn-limpar" style="margin-top:0;" onclick="removerFavorito(${i})">X</button>
        </div>
    `).join('');
}

// Usar favorito
function carregarJogoParaInputs(jogo) {
    const nums = jogo.split('-');
    const inputs = document.querySelectorAll('.input-loteria');

    nums.forEach((n, i) => {
        if (inputs[i]) inputs[i].value = parseInt(n);
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Remover favorito
function removerFavorito(idx) {
    let favs = JSON.parse(localStorage.getItem('fav_' + config.nome));
    favs.splice(idx, 1);
    localStorage.setItem('fav_' + config.nome, JSON.stringify(favs));
    carregarFavoritos();
}

// Limpar favoritos
function limparFavoritos() {
    if (confirm("Apagar todos os favoritos?")) {
        localStorage.removeItem('fav_' + config.nome);
        carregarFavoritos();
    }
}
