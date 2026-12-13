# Correção complementar — Desktop 1.1.1

O build Windows reportado gerou os dois EXEs, mas a validação posterior falhou com `Detected unsettled top-level await` durante `occupied.close()`. O código anterior reservava apenas o loopback enquanto o teste de hospedagem usava o endereço curinga. A saída não permite recuperar com certeza o erro anterior ao encerramento.

- O teste reserva `0.0.0.0`, igual ao servidor LAN, e encerra conexões inesperadas na reserva de teste.
- A limpeza é limitada e preserva exceções originais. O fallback exige a porta alternativa e um handshake WebSocket real.
- O servidor desktop usa `SO_EXCLUSIVEADDRUSE` no Windows antes do bind e trata portas indisponíveis no bind (10013/10048). Não encerra processos de terceiros nem altera o firewall. O servidor web mantém a inicialização original.
- Não altera o motor, protocolo, interface ou a versão 1.1.1.

Validação nesta correção: 13 testes JavaScript da camada desktop e 4 testes Python HTTP/WebSocket aprovados em Linux. O empacotamento Windows e o comportamento específico do Winsock não foram executados neste ambiente.

Aplique o patch na raiz do código-fonte e execute `gerar_executaveis.bat`. O verificador deve emitir `Conflito de porta e fallback LAN com Python integrado: OK` e `Validação do pacote concluída.` após a compilação. Em caso de falha, mantenha o log inteiro. Os EXEs gerados antes da validação não devem ser tratados como builds validados.
