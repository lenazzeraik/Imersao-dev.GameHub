let cardContainer = document.querySelector(".card-container");
let inputBusca = document.querySelector("#input-busca");
let filtroLista = document.querySelector(".filtro-lista");
let filtroAtivo = null; // Variável para guardar o filtro selecionado
let dados = [];
let ordemAtual = 'padrao'; // 'padrao', 'alfabetica', 'ano_asc', 'ano_desc'
let timeoutBusca = null; // Variável para o debounce da busca

// Carrega os dados do JSON assim que a página é carregada
window.addEventListener('load', async () => { // eslint-disable-line no-unused-vars
    let resposta = await fetch("data.json");
    dados = await resposta.json();

    carregarFiltros();
    carregarEstadoSalvo();
    atualizarVisualFiltros(); // Adiciona esta linha para atualizar a UI no carregamento

    // A busca inicial já renderiza os cards com os filtros/ordem aplicados
    executarBusca();
});

function carregarEstadoSalvo() {
    const filtroSalvo = localStorage.getItem('filtroAtivo');
    const ordemSalva = localStorage.getItem('ordemAtual');

    if (filtroSalvo) filtroAtivo = filtroSalvo;
    if (ordemSalva) ordemAtual = ordemSalva;
}

function carregarFiltros() {
    const todasAsTags = new Set();
    dados.forEach(jogo => jogo.tags.forEach(tag => todasAsTags.add(tag)));

    const tagsOrdenadas = Array.from(todasAsTags).sort();

    tagsOrdenadas.forEach(tag => {
        const li = document.createElement('li');
        li.textContent = tag.charAt(0).toUpperCase() + tag.slice(1);
        li.dataset.tag = tag; // Usamos data-attribute para guardar a tag
        li.onclick = (event) => {
            // Impede que o clique no 'li' se propague e feche o menu indevidamente.
            event.stopPropagation(); 
            filtrarPorTag(tag);
        };
        filtroLista.appendChild(li);
    });
}

function renderizarCards(dados) {
    cardContainer.innerHTML = ""; // Limpa o container antes de renderizar
 
    if (dados.length === 0) {
        cardContainer.innerHTML = `<p class="mensagem-vazio">Nenhum jogo encontrado com esse nome.</p>`;
        return; // Encerra a função para não tentar criar cards
    }

    for (const dado of dados) {
        let article = document.createElement("article");
        article.classList.add("card");

        // Cria os elementos de tag
        const tagsHtml = (dado.tags || [])
            .map(tag => `<span class="tag">${tag}</span>`)
            .join('');

        article.innerHTML = `
        <img src="${dado.imagem}" alt="Capa do jogo ${dado.nome}" class="card-imagem">
        <div class="card-conteudo">
            <h2>${dado.nome}</h2>
            <p>${dado.ano}</p>
            <p class="card-descricao">${dado.descrição}</p>
            <div class="card-tags">${tagsHtml}</div>
            <a href="${dado.link}" target="_blank" class="card-button">Baixe aqui</a>
        </div>
        `
        cardContainer.appendChild(article);
    }
}

function iniciarBusca() {
    clearTimeout(timeoutBusca); // Cancela a busca anterior se o usuário ainda estiver digitando
    timeoutBusca = setTimeout(() => {
        executarBusca();
    }, 300); // Espera 300ms para executar a busca
}

function executarBusca() {
    // Cria uma cópia rasa dos dados para não modificar o array original
    let resultados = [...dados];
    const termoBusca = inputBusca.value.toLowerCase();

    // 1. Aplica o filtro de tag, se houver um ativo
    if (filtroAtivo) {
        resultados = resultados.filter(dado => (dado.tags || []).includes(filtroAtivo));
    }

    // Se não houver termo de busca, a lógica para aqui, mas com os resultados já filtrados pela tag
    // Remove espaços do termo de busca para uma correspondência mais flexível
    const termoBuscaSemEspacos = termoBusca.replace(/\s/g, '');

    // 2. Aplica a busca por texto sobre o resultado do filtro (se houver texto)
    if (termoBusca.trim() !== "") {
        resultados = resultados.filter(dado => {
        const nomeSemEspacos = dado.nome.toLowerCase().replace(/\s/g, '');
        const tagsDoJogo = dado.tags || []; // Garante que 'tags' exista, mesmo que vazio

        return nomeSemEspacos.includes(termoBuscaSemEspacos) || tagsDoJogo.some(tag => tag.includes(termoBusca));
        });
    }

    // 3. Aplica a ordenação sobre o resultado final
    switch (ordemAtual) {
        case 'alfabetica':
            resultados.sort((a, b) => a.nome.localeCompare(b.nome));
            break;
        case 'ano_asc':
            resultados.sort((a, b) => a.ano - b.ano);
            break;
        case 'ano_desc':
            resultados.sort((a, b) => b.ano - a.ano);
            break;
        // No caso 'padrao', não fazemos nada, mantendo a ordem original do JSON
    }


    renderizarCards(resultados);
}

function filtrarPorTag(tag) {
    // Se o filtro clicado já for o ativo, desativa o filtro (null).
    // Senão, ativa o novo filtro.
    if (filtroAtivo === tag) {
        filtroAtivo = null;
    } else {
        filtroAtivo = tag;
    }

    // Salva ou remove o filtro do localStorage
    if (filtroAtivo) {
        localStorage.setItem('filtroAtivo', filtroAtivo);
    } else {
        localStorage.removeItem('filtroAtivo');
    }

    atualizarVisualFiltros();
    executarBusca(); // Re-executa a busca com o novo filtro aplicado, sem debounce

    // Desativa o hover temporariamente para fechar o menu de filtros
    const botaoFiltro = document.getElementById('label-filtro').parentElement;
    if (botaoFiltro) {
        botaoFiltro.classList.add('no-hover');
        setTimeout(() => botaoFiltro.classList.remove('no-hover'), 200);
    }
}

function definirOrdem(novaOrdem) {
    ordemAtual = novaOrdem;
    localStorage.setItem('ordemAtual', ordemAtual); // Salva a ordenação no localStorage

    atualizarLabelOrdenacao();

    // Desativa o hover temporariamente para fechar o menu de ordenação
    const botaoOrdenacao = document.getElementById('label-ordenacao').parentElement;
    if (botaoOrdenacao) {
        botaoOrdenacao.classList.add('no-hover');
        setTimeout(() => botaoOrdenacao.classList.remove('no-hover'), 200);
    }
    atualizarVisualFiltros(); // Reutilizamos para destacar a ordenação ativa
    executarBusca();
}

function atualizarLabelOrdenacao() {
    const label = document.getElementById('label-ordenacao');
    let textoLabel = 'Ordenar por: ';
    switch (ordemAtual) {
        case 'alfabetica': textoLabel += 'Alfabética'; break;
        case 'ano_asc': textoLabel += 'Ano (Antigo)'; break;
        case 'ano_desc': textoLabel += 'Ano (Recente)'; break;
        default: textoLabel += 'Padrão'; break;
    }
    label.textContent = textoLabel;
}

function atualizarLabelFiltro() {
    const label = document.getElementById('label-filtro');
    let textoLabel = 'Filtros';
    if (filtroAtivo) {
        // Capitaliza a primeira letra para uma melhor exibição
        const filtroCapitalizado = filtroAtivo.charAt(0).toUpperCase() + filtroAtivo.slice(1);
        textoLabel = `Filtro: ${filtroCapitalizado}`;
    }
    label.textContent = textoLabel;
}

function atualizarVisualFiltros() {
    // Atualiza o label da ordenação (importante para o carregamento inicial)
    atualizarLabelOrdenacao();
    // Atualiza o label do filtro (importante para o carregamento inicial)
    atualizarLabelFiltro();

    const todosOsFiltros = document.querySelectorAll('.filtro-lista li');

    todosOsFiltros.forEach(li => {
        // Pega a tag do data-attribute que criamos
        const tagDoElemento = li.dataset.tag;
        if (tagDoElemento === filtroAtivo) {
            li.classList.add('filtro-ativo'); // Adiciona a classe se for o filtro ativo
        } else {
            li.classList.remove('filtro-ativo'); // Remove a classe dos outros
        }
    });

    // Atualiza o visual do menu de ordenação
    const todasAsOrdens = document.querySelectorAll('#ordenar-lista li');
    todasAsOrdens.forEach(li => {
        const ordemDoElemento = li.getAttribute('onclick').split("'")[1];
        if (ordemDoElemento === ordemAtual) {
            li.classList.add('filtro-ativo');
        } else {
            li.classList.remove('filtro-ativo');
        }
    });
}