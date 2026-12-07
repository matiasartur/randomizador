const formulario = document.querySelector('.formulario')
const campoMinimo = document.querySelector('#min')
const campoMaximo = document.querySelector('#max')
const botaoSortear = document.querySelector('.botao')
const resultado = document.querySelector('.resultado')

const mesa = document.querySelector('.mesa')
const saltoDoDado = document.querySelector('.salto')
const dado = document.querySelector('.dado')
const sombraDoDado = document.querySelector('.sombra')

const formatadorDeNumero = new Intl.NumberFormat('pt-BR')
const preferenciaPorMenosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)')

const DURACAO_DA_JOGADA_EM_MS = 1200
const MOMENTO_DO_IMPACTO_NA_MESA = 0.7
const MARGEM_PARA_O_TEXTO_CABER = 0.97

const INCLINACAO_DO_DADO = 'rotateX(-24deg) rotateY(-32deg)'

const ROTACAO_PARA_MOSTRAR_CADA_FACE = {
    1: { x: 0, y: 0 },
    2: { x: 0, y: -90 },
    3: { x: -90, y: 0 },
    4: { x: 90, y: 0 },
    5: { x: 0, y: 90 },
    6: { x: 0, y: 180 },
}

const QUADROS_DO_SALTO = [
    { offset: 0, transform: 'translateY(0) scale(1, 1)', easing: 'ease-out' },
    { offset: 0.1, transform: 'translateY(6px) scale(1.06, 0.92)', easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
    { offset: 0.42, transform: 'translateY(-130px) scale(1, 1)', easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' },
    { offset: 0.7, transform: 'translateY(0) scale(1.1, 0.88)', easing: 'ease-out' },
    { offset: 0.82, transform: 'translateY(-22px) scale(1, 1)', easing: 'ease-in' },
    { offset: 0.93, transform: 'translateY(0) scale(1.03, 0.97)', easing: 'ease-out' },
    { offset: 1, transform: 'translateY(0) scale(1, 1)' },
]

const QUADROS_DA_SOMBRA = [
    { offset: 0, transform: 'scale(1)', opacity: 1, easing: 'ease-out' },
    { offset: 0.1, transform: 'scale(1.05)', opacity: 1, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
    { offset: 0.42, transform: 'scale(0.45)', opacity: 0.3, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' },
    { offset: 0.7, transform: 'scale(1.12)', opacity: 1, easing: 'ease-out' },
    { offset: 0.82, transform: 'scale(0.85)', opacity: 0.75, easing: 'ease-in' },
    { offset: 1, transform: 'scale(1)', opacity: 1 },
]

let rotacaoAtualDoDado = { ...ROTACAO_PARA_MOSTRAR_CADA_FACE[5] }
let dadoEstaRolando = false
let textoMaisLongoDoIntervalo = ''


function sortearNumeroEntre(minimo, maximo) {
    return Math.floor(Math.random() * (maximo - minimo + 1)) + minimo
}

function formatarNumero(numero) {
    return formatadorDeNumero.format(numero)
}

function deveEvitarAnimacoes() {
    return preferenciaPorMenosMovimento.matches
}


function montarTransformDoDado(rotacao) {
    return `${INCLINACAO_DO_DADO} rotateX(${rotacao.x}deg) rotateY(${rotacao.y}deg)`
}

function calcularAnguloComVoltas(anguloAtual, anguloDaFace, voltasExtras) {
    const voltasAteAlcancarAtual = Math.ceil((anguloAtual - anguloDaFace) / 360)
    const voltasTotais = voltasAteAlcancarAtual + voltasExtras

    return anguloDaFace + 360 * voltasTotais
}

function calcularRotacaoFinal(face) {
    const rotacaoDaFace = ROTACAO_PARA_MOSTRAR_CADA_FACE[face]

    return {
        x: calcularAnguloComVoltas(rotacaoAtualDoDado.x, rotacaoDaFace.x, 2),
        y: calcularAnguloComVoltas(rotacaoAtualDoDado.y, rotacaoDaFace.y, sortearNumeroEntre(1, 2)),
    }
}

function animarGiroDoDado(transformInicial, transformFinal) {
    const quadrosDoGiro = [
        { offset: 0, transform: transformInicial, easing: 'cubic-bezier(0.25, 0.6, 0.35, 1)' },
        { offset: MOMENTO_DO_IMPACTO_NA_MESA, transform: transformFinal },
        { offset: 1, transform: transformFinal },
    ]

    return dado.animate(quadrosDoGiro, DURACAO_DA_JOGADA_EM_MS)
}

function jogarDado(face) {
    const transformInicial = montarTransformDoDado(rotacaoAtualDoDado)

    rotacaoAtualDoDado = calcularRotacaoFinal(face)

    const transformFinal = montarTransformDoDado(rotacaoAtualDoDado)
    dado.style.transform = transformFinal

    if (deveEvitarAnimacoes()) {
        return Promise.resolve()
    }

    mesa.classList.add('mesa--jogando')

    const animacoes = [
        animarGiroDoDado(transformInicial, transformFinal),
        saltoDoDado.animate(QUADROS_DO_SALTO, DURACAO_DA_JOGADA_EM_MS),
        sombraDoDado.animate(QUADROS_DA_SOMBRA, DURACAO_DA_JOGADA_EM_MS),
    ]

    const todasTerminarem = Promise.all(animacoes.map((animacao) => animacao.finished))

    return todasTerminarem.then(() => {
        mesa.classList.remove('mesa--jogando')
    })
}

function escolherFaceDoDado(minimo, maximo, numeroSorteado) {
    const intervaloCabeNumDado = minimo >= 1 && maximo <= 6

    if (intervaloCabeNumDado) {
        return numeroSorteado
    }

    return sortearNumeroEntre(1, 6)
}


function medirTextoEEspacoDisponivel(elemento) {
    const estilo = getComputedStyle(elemento)
    const espacamentoInterno = parseFloat(estilo.paddingLeft) + parseFloat(estilo.paddingRight)
    const espacoDisponivel = elemento.clientWidth - espacamentoInterno

    if (elemento instanceof HTMLInputElement) {
        const larguraDoTexto = elemento.scrollWidth - espacamentoInterno
        return { larguraDoTexto, espacoDisponivel }
    }

    const trechoDoTexto = document.createRange()
    trechoDoTexto.selectNodeContents(elemento)
    const larguraDoTexto = trechoDoTexto.getBoundingClientRect().width

    return { larguraDoTexto, espacoDisponivel }
}

function reduzirFonteSeNaoCouber(elemento) {
    elemento.style.fontSize = ''

    const { larguraDoTexto, espacoDisponivel } = medirTextoEEspacoDisponivel(elemento)

    if (larguraDoTexto <= espacoDisponivel) {
        return
    }

    const tamanhoAtual = parseFloat(getComputedStyle(elemento).fontSize)
    const proporcao = espacoDisponivel / larguraDoTexto
    const novoTamanho = Math.floor(tamanhoAtual * proporcao * MARGEM_PARA_O_TEXTO_CABER)

    elemento.style.fontSize = `${novoTamanho}px`
}

function ajustarFonteDoResultado() {
    if (textoMaisLongoDoIntervalo === '') {
        return
    }

    const textoAtual = resultado.textContent

    resultado.textContent = textoMaisLongoDoIntervalo
    reduzirFonteSeNaoCouber(resultado)
    resultado.textContent = textoAtual
}

function ajustarFonteDosCampos() {
    reduzirFonteSeNaoCouber(campoMinimo)
    reduzirFonteSeNaoCouber(campoMaximo)
}

function definirTextoMaisLongoDoIntervalo(minimo, maximo) {
    const textoMinimo = formatarNumero(minimo)
    const textoMaximo = formatarNumero(maximo)

    if (textoMinimo.length > textoMaximo.length) {
        textoMaisLongoDoIntervalo = textoMinimo
    } else {
        textoMaisLongoDoIntervalo = textoMaximo
    }
}


function forcarNovoCalculoDeLayout(elemento) {
    elemento.getBoundingClientRect()
}

function mostrarErro(mensagem) {
    textoMaisLongoDoIntervalo = ''

    resultado.classList.remove('resultado--animando', 'resultado--revelado')
    resultado.classList.add('resultado--erro')
    resultado.style.fontSize = ''
    resultado.textContent = mensagem
}

function revelarNumero(numero) {
    resultado.textContent = formatarNumero(numero)
    resultado.classList.remove('resultado--animando', 'resultado--revelado')

    forcarNovoCalculoDeLayout(resultado)

    resultado.classList.add('resultado--revelado')
}

function rolarNumerosEnquantoODadoGira(minimo, maximo) {
    if (!dadoEstaRolando) {
        return
    }

    resultado.textContent = formatarNumero(sortearNumeroEntre(minimo, maximo))

    requestAnimationFrame(() => rolarNumerosEnquantoODadoGira(minimo, maximo))
}

function iniciarRolagem() {
    dadoEstaRolando = true
    botaoSortear.setAttribute('aria-disabled', 'true')
    resultado.classList.add('resultado--animando')
}

function encerrarRolagem() {
    dadoEstaRolando = false
    botaoSortear.removeAttribute('aria-disabled')
}

function sortearEMostrar(minimo, maximo) {
    const numeroSorteado = sortearNumeroEntre(minimo, maximo)
    const face = escolherFaceDoDado(minimo, maximo, numeroSorteado)

    resultado.classList.remove('resultado--erro', 'resultado--revelado')

    definirTextoMaisLongoDoIntervalo(minimo, maximo)
    ajustarFonteDoResultado()

    if (deveEvitarAnimacoes()) {
        jogarDado(face)
        revelarNumero(numeroSorteado)
        return
    }

    iniciarRolagem()
    rolarNumerosEnquantoODadoGira(minimo, maximo)

    jogarDado(face).then(() => {
        encerrarRolagem()
        revelarNumero(numeroSorteado)
    })
}


function lerIntervaloDigitado() {
    if (campoMinimo.value === '' || campoMaximo.value === '') {
        return { erro: 'Preencha os dois campos' }
    }

    const minimo = Math.ceil(Number(campoMinimo.value))
    const maximo = Math.floor(Number(campoMaximo.value))

    if (!Number.isSafeInteger(minimo) || !Number.isSafeInteger(maximo)) {
        return { erro: 'Número muito grande' }
    }

    if (minimo > maximo) {
        return { erro: 'O mínimo deve ser menor que o máximo' }
    }

    return { minimo, maximo }
}

function aoEnviarFormulario(evento) {
    evento.preventDefault()

    if (dadoEstaRolando) {
        return
    }

    ajustarFonteDosCampos()

    const intervalo = lerIntervaloDigitado()

    if (intervalo.erro) {
        mostrarErro(intervalo.erro)
        return
    }

    sortearEMostrar(intervalo.minimo, intervalo.maximo)
}

function aoRedimensionarJanela() {
    ajustarFonteDoResultado()
    ajustarFonteDosCampos()
}


formulario.addEventListener('submit', aoEnviarFormulario)
campoMinimo.addEventListener('input', () => reduzirFonteSeNaoCouber(campoMinimo))
campoMaximo.addEventListener('input', () => reduzirFonteSeNaoCouber(campoMaximo))
window.addEventListener('resize', aoRedimensionarJanela)
