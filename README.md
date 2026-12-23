# Centro — integração única local sobre v16
**Candidato não publicado.** Fonte obtida por leitura de `tsvalencio-IA/space-chat-scanner/index.html` na versão v16 e conferida novamente antes de empacotar: mesma fonte. SHA256 da base salva: fafe5c196bddefd6ddd06240836074b8a2ad9aebd778afb4117c8f1fae4816fc. O nome local “v16 + integração local” não é uma implantação oficial.

## Integração pelo Muzi
1. Antes de integrar, confira novamente a versão/commit atual. Se divergiu da v16, faça merge do patch e resolva diferenças; **não sobrescreva** a nova fonte.
2. `integracao-v16.patch` altera somente index.html; copie também `chat-enhancements.mjs`, `centro-live-voz.mjs` e a árvore `ferramentas/` para a mesma pasta raiz da Central. O `index.html` consolidado pode substituir a base **somente se ainda corresponder à v16**. Não trocar config.js, regras, manifest nem banco. Não aplicar exclusão de arquivos.
3. Validar os controles usando a sala de teste e os três perfis. Antes da publicação autorizada, conferir o MIME JS de .mjs no Pages e atualização de cache/revisão do service worker. O pacote não inclui alterações a sw.js, manifest ou regras, porque a versão oficial está em trabalho paralelo.
4. Só publicar após a aprovação correspondente. A mudança não toca os dados existentes (ROOM permanece rooms/scanner; consulta, controles de projetos e 69 cartões não são recriados; histórico, autorizações e jogo permanecem no banco). Jogo fica oculto na interface, não excluído.

## Entrega
- Cabeçalho e atalhos abrem as abas via data-tab; botões Muzi/thIAguinho focam Chat e acrescentam menção ao rascunho sem enviar nem sair da sala.
- Paletas/tema dentro de Configurações, recolhidas; jogo fora da navegação; ferramentas reais rotuladas separadamente de pedidos de IA.
- Layout mobile por flex-wrap (inclui barra de ferramentas do chat), largura limitada e área inferior ajustada via ResizeObserver; anexos em lista vertical ao exceder. Mensagens longas recolhíveis com Ler mais/Recolher e cópia integral.
- Imagem (recorte, escala, formatos/compressão), Produção (menu), Código (HTML/CSS/JS e prévia isolada), Cinema (slideshow com exportação conforme navegador) são HTMLs reais independentes e locais. Não prometem geração de imagem/vídeo por IA.
- Chat: cópia individual/múltipla, colagem/anexo com miniaturas, confirmação por Enviar, retenção de anexos não enviados, contador persistente por UID + sala + maior data real lida, não confunde histórico com novas mensagens. Leitura local por aparelho, até janela existente de 300 mensagens.
- Voz local pt-BR: opt-in explícito, só novas respostas dos assistentes conhecidos por UID e papel do membro, não lê arquivos/autorizações/histórico automaticamente. Ouvir manual/Parar. Desliga ao sair do chat, ocultar página ou trocar conta. Sem provedor de TTS remoto; o ditado anterior é mantido e requer verificação separada para reconhecimento offline.

## QA
PASS: sintaxe dos scripts e módulos; links locais presentes; teste do patch em cópia limpa; navegação e atalhos sem autoenvio em VM; teste do chat em DOM/Firebase mock + Canvas real (colagem, JPEG, copiar múltiplos, persistência e retry sem duplicar); voz em speechSynthesis mock (opt-in, UID, sem leitura de histórico, apenas voice.localService, parada). 
**Ainda não homologado no Chrome/Android/iOS físico**: binário Chromium local indisponível. Testar visual em 360/390/430px, colagem de imagem, anexos maiores e envio, áudio local em dispositivo que ofereça voz pt-BR, download/exportação e botão Voltar do menu de ferramentas. Exportação de vídeo ainda depende de teste real de MediaRecorder, não declare aprovada. As ferramentas locais não entram no servidor, e o editor de código não é terminal do sistema operacional.
