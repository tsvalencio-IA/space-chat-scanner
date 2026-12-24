# Proposta isolada (NÃO publicar no Firebase)
A consulta aos nomes comuns de rules (database.rules.json, firebase.json, firebase-rules.json, rules.json, database.rules, firebase/database.rules.json) retornou 404. README confirma que a configuração/regras de produção eram separadas. Portanto não se afirma que a produção aceita o novo campo. O mock de CI não é evidência de segurança do Firebase.

O candidato adiciona apenas o campo opcional **replyTo** à mensagem enviada. A mensagem continua no caminho existente `rooms/scanner/messages/$messageId`; a referência não é URL, não é texto citado, não abre outras salas e não dispara relay adicional. O cliente só pode escolher um alvo presente na janela de histórico atual e inclui a referência uma única vez no primeiro envio (texto ou primeiro anexo).

Antes da homologação real, levantar as regras efetivas e integrar, sem remover as validações existentes de autenticação, membro ativo, imutabilidade, tipos, limites, índices e autor:
- Adicionar `replyTo` à allowlist (se houver `$other: {".validate": false}`).
- Validação proposta no filho `replyTo` de `rooms/scanner/messages/$messageId`:
```
".validate": "newData.isString() && newData.val().matches(/^[A-Za-z0-9_-]{1,128}$/) && newData.val() !== $messageId && root.child('rooms').child('scanner').child('messages').child(newData.val()).exists()"
```
- Se a regra de mensagem tem allowlist/comprimento fixo, admitir campo opcional sem exigir que mensagens antigas tenham referência. Não ampliar .write nem .read.
- Teste de emulador com as regras efetivas: mensagem comum antiga, texto/arquivo replyTo válido do mesmo caminho, alvo ausente, id inválido, autocitação, tentativa de referência a outra sala, usuário sem membro/pausado e tentativa de editar mensagem existente.
- Não implantar em produção sem esses testes e autorização separada. Se as regras atuais rejeitarem o campo, o candidato deve manter o rascunho e mostrar erro; não remover replyTo silenciosamente e nem reenviar sem referência.
