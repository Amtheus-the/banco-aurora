      >>SOURCE FORMAT FREE
*> ====================================================================
*> BANCO.COB - Mini sistema bancario em COBOL (GnuCOBOL)
*>
*> O que este programa demonstra (tudo isso e o dia a dia de banco):
*>   1. Arquivo INDEXADO (tipo VSAM) com acesso por chave e sequencial
*>   2. Aritmetica DECIMAL exata com COMP-3 (nada de erro de float!)
*>   3. Processamento em LOTE de transacoes (deposito/saque/transf.)
*>   4. Regras de negocio: cheque especial, tarifa, poupanca, juros
*>   5. Digito verificador (modulo 11) do numero da conta
*>   6. Relatorio formatado em padrao brasileiro (1.234,56)
*>   7. Arquivo de extrato/auditoria de todas as operacoes
*> ====================================================================
IDENTIFICATION DIVISION.
PROGRAM-ID. BANCO.
AUTHOR. ESTUDO-COBOL.

ENVIRONMENT DIVISION.
CONFIGURATION SECTION.
SPECIAL-NAMES.
    DECIMAL-POINT IS COMMA.
INPUT-OUTPUT SECTION.
FILE-CONTROL.
    SELECT ARQ-CONTAS ASSIGN TO "contas.dat"
        ORGANIZATION IS INDEXED
        ACCESS MODE IS DYNAMIC
        RECORD KEY IS CT-NUMERO
        FILE STATUS IS WS-FS-CONTAS.
    SELECT ARQ-EXTRATO ASSIGN TO "extrato.txt"
        ORGANIZATION IS LINE SEQUENTIAL
        FILE STATUS IS WS-FS-EXT.

DATA DIVISION.
FILE SECTION.
FD  ARQ-CONTAS.
01  REG-CONTA.
    05 CT-NUMERO        PIC 9(6).
    05 CT-TITULAR       PIC X(25).
    05 CT-TIPO          PIC X.              *> C=corrente  P=poupanca
    05 CT-SALDO         PIC S9(9)V99 COMP-3.
    05 CT-LIMITE        PIC 9(7)V99  COMP-3. *> cheque especial
    05 CT-QTD-MOV       PIC 9(5).

FD  ARQ-EXTRATO.
01  REG-EXTRATO         PIC X(100).

WORKING-STORAGE SECTION.
01  WS-FS-CONTAS        PIC XX.
01  WS-FS-EXT           PIC XX.
01  WS-I                PIC 99.
01  WS-J                PIC 99.
01  WS-OK               PIC X.
01  WS-FIM              PIC X.

*> ---------- Carga inicial de contas (tabela com VALUE) -------------
01  TAB-CONTAS-DADOS.
    05 FILLER PIC 9(6)    VALUE 1.
    05 FILLER PIC X(25)   VALUE "ANA PAULA SOUZA".
    05 FILLER PIC X       VALUE "C".
    05 FILLER PIC 9(7)V99 VALUE 1500,00.
    05 FILLER PIC 9(7)V99 VALUE 1000,00.

    05 FILLER PIC 9(6)    VALUE 2.
    05 FILLER PIC X(25)   VALUE "CARLOS EDUARDO LIMA".
    05 FILLER PIC X       VALUE "C".
    05 FILLER PIC 9(7)V99 VALUE 800,00.
    05 FILLER PIC 9(7)V99 VALUE 500,00.

    05 FILLER PIC 9(6)    VALUE 3.
    05 FILLER PIC X(25)   VALUE "MARIA FERNANDA COSTA".
    05 FILLER PIC X       VALUE "C".
    05 FILLER PIC 9(7)V99 VALUE 200,00.
    05 FILLER PIC 9(7)V99 VALUE 300,00.

    05 FILLER PIC 9(6)    VALUE 4.
    05 FILLER PIC X(25)   VALUE "JOSE ROBERTO ALVES".
    05 FILLER PIC X       VALUE "P".
    05 FILLER PIC 9(7)V99 VALUE 1000,00.
    05 FILLER PIC 9(7)V99 VALUE 0.

    05 FILLER PIC 9(6)    VALUE 5.
    05 FILLER PIC X(25)   VALUE "LUCIA HELENA ROCHA".
    05 FILLER PIC X       VALUE "P".
    05 FILLER PIC 9(7)V99 VALUE 25000,00.
    05 FILLER PIC 9(7)V99 VALUE 0.
01  TAB-CONTAS REDEFINES TAB-CONTAS-DADOS.
    05 TC-ENTRADA OCCURS 5 TIMES.
       10 TC-NUMERO    PIC 9(6).
       10 TC-TITULAR   PIC X(25).
       10 TC-TIPO      PIC X.
       10 TC-SALDO     PIC 9(7)V99.
       10 TC-LIMITE    PIC 9(7)V99.

*> ---------- Lote de transacoes do dia -------------------------------
*> tipo: D=deposito S=saque T=transferencia
01  TAB-TRANS-DADOS.
    05 FILLER PIC X VALUE "D". 05 FILLER PIC 9(6) VALUE 1.
    05 FILLER PIC 9(6) VALUE 0. 05 FILLER PIC 9(7)V99 VALUE 500,00.
    05 FILLER PIC X VALUE "S". 05 FILLER PIC 9(6) VALUE 2.
    05 FILLER PIC 9(6) VALUE 0. 05 FILLER PIC 9(7)V99 VALUE 300,00.
    05 FILLER PIC X VALUE "S". 05 FILLER PIC 9(6) VALUE 3.
    05 FILLER PIC 9(6) VALUE 0. 05 FILLER PIC 9(7)V99 VALUE 450,00.
    05 FILLER PIC X VALUE "T". 05 FILLER PIC 9(6) VALUE 1.
    05 FILLER PIC 9(6) VALUE 2. 05 FILLER PIC 9(7)V99 VALUE 1000,00.
    05 FILLER PIC X VALUE "S". 05 FILLER PIC 9(6) VALUE 4.
    05 FILLER PIC 9(6) VALUE 0. 05 FILLER PIC 9(7)V99 VALUE 2000,00.
    05 FILLER PIC X VALUE "D". 05 FILLER PIC 9(6) VALUE 99.
    05 FILLER PIC 9(6) VALUE 0. 05 FILLER PIC 9(7)V99 VALUE 100,00.
    05 FILLER PIC X VALUE "T". 05 FILLER PIC 9(6) VALUE 2.
    05 FILLER PIC 9(6) VALUE 3. 05 FILLER PIC 9(7)V99 VALUE 200,00.
    05 FILLER PIC X VALUE "T". 05 FILLER PIC 9(6) VALUE 5.
    05 FILLER PIC 9(6) VALUE 4. 05 FILLER PIC 9(7)V99 VALUE 5000,00.
    05 FILLER PIC X VALUE "X". 05 FILLER PIC 9(6) VALUE 1.
    05 FILLER PIC 9(6) VALUE 0. 05 FILLER PIC 9(7)V99 VALUE 10,00.
    05 FILLER PIC X VALUE "T". 05 FILLER PIC 9(6) VALUE 3.
    05 FILLER PIC 9(6) VALUE 1. 05 FILLER PIC 9(7)V99 VALUE 900,00.
01  TAB-TRANS REDEFINES TAB-TRANS-DADOS.
    05 TT-ENTRADA OCCURS 10 TIMES.
       10 TT-TIPO      PIC X.
       10 TT-ORIGEM    PIC 9(6).
       10 TT-DESTINO   PIC 9(6).
       10 TT-VALOR     PIC 9(7)V99.

*> ---------- Variaveis de trabalho -----------------------------------
01  WS-TRANSACAO.
    05 WS-TIPO          PIC X.
    05 WS-ORIGEM        PIC 9(6).
    05 WS-DESTINO       PIC 9(6).
    05 WS-VALOR         PIC 9(7)V99.

01  WS-TARIFA           PIC 9(3)V99.
01  WS-TARIFA-TRANSF    PIC 9(3)V99 VALUE 2,50.
01  WS-TOTAL-DEBITO     PIC S9(10)V99.
01  WS-DISPONIVEL       PIC S9(10)V99.
01  WS-TIPO-ORIG        PIC X.
01  WS-JUROS            PIC S9(9)V99.
01  WS-TAXA-POUPANCA    PIC 9V999 VALUE 0,005.
01  WS-TAXA-CHEQUE      PIC 9V999 VALUE 0,080.

01  WS-STATUS           PIC X(10).
01  WS-DESC             PIC X(10).
01  WS-MOTIVO           PIC X(30).
01  WS-LINHA            PIC X(100).

*> ---------- Acumuladores do relatorio -------------------------------
01  WS-QTD-APROV        PIC 9(3) VALUE 0.
01  WS-QTD-REJ          PIC 9(3) VALUE 0.
01  WS-TOT-TARIFAS      PIC 9(7)V99 VALUE 0.
01  WS-TOT-RENDIM       PIC 9(9)V99 VALUE 0.
01  WS-TOT-JUROS        PIC 9(9)V99 VALUE 0.
01  WS-TOT-SALDOS       PIC S9(11)V99 VALUE 0.

*> ---------- Digito verificador (modulo 11) --------------------------
01  WS-NUM-DV           PIC 9(6).
01  WS-NUM-DV-R REDEFINES WS-NUM-DV.
    05 WS-DIG           PIC 9 OCCURS 6 TIMES.
01  WS-SOMA             PIC 9(4).
01  WS-RESTO            PIC 99.
01  WS-DV-TMP           PIC 99.
01  WS-DV               PIC 9.

*> ---------- Campos editados (formato brasileiro) --------------------
01  WS-VALOR-ED         PIC ZZZ.ZZZ.ZZ9,99.
01  WS-SALDO-ED         PIC ----.---.--9,99.
01  WS-TOTAL-ED         PIC ---.---.---.--9,99.
01  WS-MOV-ED           PIC ZZZZ9.

PROCEDURE DIVISION.
0000-PRINCIPAL.
    PERFORM 1000-INICIALIZA
    PERFORM 2000-CRIA-CONTAS
    DISPLAY " "
    DISPLAY "=== SALDOS INICIAIS ==="
    PERFORM 6000-LISTA-CONTAS
    DISPLAY " "
    DISPLAY "=== PROCESSAMENTO DO LOTE DE TRANSACOES ==="
    PERFORM 3000-PROCESSA-LOTE
        VARYING WS-I FROM 1 BY 1 UNTIL WS-I > 10
    DISPLAY " "
    DISPLAY "=== FECHAMENTO MENSAL (RENDIMENTO E JUROS) ==="
    PERFORM 5000-FECHAMENTO-MENSAL
    DISPLAY " "
    DISPLAY "=== SALDOS FINAIS ==="
    PERFORM 6000-LISTA-CONTAS
    PERFORM 7000-RESUMO
    CLOSE ARQ-CONTAS ARQ-EXTRATO
    DISPLAY " "
    DISPLAY "Extrato completo gravado em extrato.txt"
    STOP RUN.

*> --------------------------------------------------------------------
1000-INICIALIZA.
    *> Cria o arquivo indexado do zero e reabre para leitura/escrita
    OPEN OUTPUT ARQ-CONTAS
    CLOSE ARQ-CONTAS
    OPEN I-O ARQ-CONTAS
    IF WS-FS-CONTAS NOT = "00"
        DISPLAY "ERRO ao abrir contas.dat. STATUS=" WS-FS-CONTAS
        STOP RUN
    END-IF
    OPEN OUTPUT ARQ-EXTRATO.

*> --------------------------------------------------------------------
2000-CRIA-CONTAS.
    PERFORM VARYING WS-I FROM 1 BY 1 UNTIL WS-I > 5
        MOVE TC-NUMERO(WS-I)  TO CT-NUMERO
        MOVE TC-TITULAR(WS-I) TO CT-TITULAR
        MOVE TC-TIPO(WS-I)    TO CT-TIPO
        MOVE TC-SALDO(WS-I)   TO CT-SALDO
        MOVE TC-LIMITE(WS-I)  TO CT-LIMITE
        MOVE 0                TO CT-QTD-MOV
        WRITE REG-CONTA
            INVALID KEY DISPLAY "Conta duplicada: " CT-NUMERO
        END-WRITE
    END-PERFORM.

*> --------------------------------------------------------------------
3000-PROCESSA-LOTE.
    MOVE TT-ENTRADA(WS-I) TO WS-TRANSACAO
    MOVE SPACES TO WS-MOTIVO
    EVALUATE WS-TIPO
        WHEN "D" PERFORM 3100-DEPOSITO
        WHEN "S" PERFORM 3200-SAQUE
        WHEN "T" PERFORM 3300-TRANSFERENCIA
        WHEN OTHER
            MOVE "INVALIDA" TO WS-DESC
            MOVE "TIPO DE OPERACAO INVALIDO" TO WS-MOTIVO
            PERFORM 4100-REJEITA
    END-EVALUATE.

*> --------------------------------------------------------------------
3100-DEPOSITO.
    MOVE "DEPOSITO" TO WS-DESC
    PERFORM 3900-LE-ORIGEM
    IF WS-OK = "N"
        MOVE "CONTA INEXISTENTE" TO WS-MOTIVO
        PERFORM 4100-REJEITA
    ELSE
        ADD WS-VALOR TO CT-SALDO
        ADD 1 TO CT-QTD-MOV
        REWRITE REG-CONTA
        PERFORM 4000-APROVA
    END-IF.

*> --------------------------------------------------------------------
3200-SAQUE.
    MOVE "SAQUE" TO WS-DESC
    PERFORM 3900-LE-ORIGEM
    IF WS-OK = "N"
        MOVE "CONTA INEXISTENTE" TO WS-MOTIVO
        PERFORM 4100-REJEITA
    ELSE
        *> Disponivel = saldo + cheque especial
        COMPUTE WS-DISPONIVEL = CT-SALDO + CT-LIMITE
        IF WS-VALOR > WS-DISPONIVEL
            MOVE "SALDO INSUFICIENTE" TO WS-MOTIVO
            PERFORM 4100-REJEITA
        ELSE
            SUBTRACT WS-VALOR FROM CT-SALDO
            ADD 1 TO CT-QTD-MOV
            REWRITE REG-CONTA
            PERFORM 4000-APROVA
        END-IF
    END-IF.

*> --------------------------------------------------------------------
3300-TRANSFERENCIA.
    MOVE "TRANSFER." TO WS-DESC
    IF WS-ORIGEM = WS-DESTINO
        MOVE "ORIGEM IGUAL AO DESTINO" TO WS-MOTIVO
        PERFORM 4100-REJEITA
    ELSE
        PERFORM 3900-LE-ORIGEM
        IF WS-OK = "N"
            MOVE "CONTA ORIGEM INEXISTENTE" TO WS-MOTIVO
            PERFORM 4100-REJEITA
        ELSE
            MOVE CT-TIPO TO WS-TIPO-ORIG
            *> Conta corrente paga tarifa; poupanca nao
            IF WS-TIPO-ORIG = "C"
                MOVE WS-TARIFA-TRANSF TO WS-TARIFA
            ELSE
                MOVE 0 TO WS-TARIFA
            END-IF
            COMPUTE WS-TOTAL-DEBITO = WS-VALOR + WS-TARIFA
            COMPUTE WS-DISPONIVEL   = CT-SALDO + CT-LIMITE
            IF WS-TOTAL-DEBITO > WS-DISPONIVEL
                MOVE "SALDO INSUFICIENTE" TO WS-MOTIVO
                PERFORM 4100-REJEITA
            ELSE
                PERFORM 3350-EFETIVA-TRANSFERENCIA
            END-IF
        END-IF
    END-IF.

3350-EFETIVA-TRANSFERENCIA.
    *> 1) credita o destino (se existir)
    MOVE WS-DESTINO TO CT-NUMERO
    READ ARQ-CONTAS KEY IS CT-NUMERO
        INVALID KEY MOVE "N" TO WS-OK
        NOT INVALID KEY MOVE "S" TO WS-OK
    END-READ
    IF WS-OK = "N"
        MOVE "CONTA DESTINO INEXISTENTE" TO WS-MOTIVO
        PERFORM 4100-REJEITA
    ELSE
        ADD WS-VALOR TO CT-SALDO
        ADD 1 TO CT-QTD-MOV
        REWRITE REG-CONTA
        *> 2) debita a origem (valor + tarifa)
        PERFORM 3900-LE-ORIGEM
        SUBTRACT WS-TOTAL-DEBITO FROM CT-SALDO
        ADD 1 TO CT-QTD-MOV
        REWRITE REG-CONTA
        ADD WS-TARIFA TO WS-TOT-TARIFAS
        IF WS-TARIFA > 0
            MOVE "TARIFA R$ 2,50 COBRADA" TO WS-MOTIVO
        END-IF
        PERFORM 4000-APROVA
    END-IF.

*> Leitura da conta de origem pela CHAVE (acesso aleatorio)
3900-LE-ORIGEM.
    MOVE WS-ORIGEM TO CT-NUMERO
    READ ARQ-CONTAS KEY IS CT-NUMERO
        INVALID KEY MOVE "N" TO WS-OK
        NOT INVALID KEY MOVE "S" TO WS-OK
    END-READ.

*> --------------------------------------------------------------------
4000-APROVA.
    MOVE "APROVADA" TO WS-STATUS
    ADD 1 TO WS-QTD-APROV
    PERFORM 4200-REGISTRA.

4100-REJEITA.
    MOVE "REJEITADA" TO WS-STATUS
    ADD 1 TO WS-QTD-REJ
    PERFORM 4200-REGISTRA.

4200-REGISTRA.
    MOVE WS-VALOR TO WS-VALOR-ED
    MOVE SPACES TO WS-LINHA
    STRING WS-STATUS DELIMITED BY SIZE
           " "       DELIMITED BY SIZE
           WS-DESC   DELIMITED BY SIZE
           " "       DELIMITED BY SIZE
           WS-ORIGEM DELIMITED BY SIZE
           " -> "    DELIMITED BY SIZE
           WS-DESTINO DELIMITED BY SIZE
           " R$ "    DELIMITED BY SIZE
           WS-VALOR-ED DELIMITED BY SIZE
           "  "      DELIMITED BY SIZE
           WS-MOTIVO DELIMITED BY SIZE
           INTO WS-LINHA
    END-STRING
    DISPLAY WS-LINHA
    WRITE REG-EXTRATO FROM WS-LINHA.

*> --------------------------------------------------------------------
*> Passa por TODAS as contas em ordem de chave (leitura sequencial)
5000-FECHAMENTO-MENSAL.
    MOVE 0 TO CT-NUMERO
    START ARQ-CONTAS KEY IS >= CT-NUMERO
        INVALID KEY MOVE "S" TO WS-FIM
        NOT INVALID KEY MOVE "N" TO WS-FIM
    END-START
    PERFORM UNTIL WS-FIM = "S"
        READ ARQ-CONTAS NEXT
            AT END MOVE "S" TO WS-FIM
            NOT AT END PERFORM 5100-APLICA-REGRA-MENSAL
        END-READ
    END-PERFORM.

5100-APLICA-REGRA-MENSAL.
    EVALUATE TRUE
        WHEN CT-TIPO = "P"
            *> Poupanca rende 0,5% ao mes sobre o saldo
            COMPUTE WS-JUROS ROUNDED = CT-SALDO * WS-TAXA-POUPANCA
            ADD WS-JUROS TO CT-SALDO
            ADD WS-JUROS TO WS-TOT-RENDIM
            REWRITE REG-CONTA
            MOVE WS-JUROS TO WS-VALOR-ED
            DISPLAY "Conta " CT-NUMERO " rendimento poupanca  R$ "
                    WS-VALOR-ED
        WHEN CT-TIPO = "C" AND CT-SALDO < 0
            *> Cheque especial: 8% ao mes sobre o saldo devedor
            COMPUTE WS-JUROS ROUNDED = CT-SALDO * WS-TAXA-CHEQUE
            ADD WS-JUROS TO CT-SALDO
            SUBTRACT WS-JUROS FROM WS-TOT-JUROS
            REWRITE REG-CONTA
            COMPUTE WS-JUROS = 0 - WS-JUROS
            MOVE WS-JUROS TO WS-VALOR-ED
            DISPLAY "Conta " CT-NUMERO " juros cheque esp.    R$ "
                    WS-VALOR-ED
        WHEN OTHER
            CONTINUE
    END-EVALUATE.

*> --------------------------------------------------------------------
6000-LISTA-CONTAS.
    DISPLAY "CONTA     TITULAR                   T          SALDO  MOV"
    DISPLAY "-----------------------------------------------------------"
    MOVE 0 TO WS-TOT-SALDOS
    MOVE 0 TO CT-NUMERO
    START ARQ-CONTAS KEY IS >= CT-NUMERO
        INVALID KEY MOVE "S" TO WS-FIM
        NOT INVALID KEY MOVE "N" TO WS-FIM
    END-START
    PERFORM UNTIL WS-FIM = "S"
        READ ARQ-CONTAS NEXT
            AT END MOVE "S" TO WS-FIM
            NOT AT END
                PERFORM 6100-CALCULA-DV
                MOVE CT-SALDO   TO WS-SALDO-ED
                MOVE CT-QTD-MOV TO WS-MOV-ED
                ADD CT-SALDO TO WS-TOT-SALDOS
                DISPLAY CT-NUMERO "-" WS-DV "  " CT-TITULAR " "
                        CT-TIPO " " WS-SALDO-ED " " WS-MOV-ED
        END-READ
    END-PERFORM
    MOVE WS-TOT-SALDOS TO WS-TOTAL-ED
    DISPLAY "TOTAL DEPOSITADO NO BANCO:      R$ " WS-TOTAL-ED.

*> Digito verificador modulo 11: pesos 2..7 da direita para a esquerda
6100-CALCULA-DV.
    MOVE CT-NUMERO TO WS-NUM-DV
    MOVE 0 TO WS-SOMA
    PERFORM VARYING WS-J FROM 1 BY 1 UNTIL WS-J > 6
        COMPUTE WS-SOMA = WS-SOMA + WS-DIG(WS-J) * (8 - WS-J)
    END-PERFORM
    COMPUTE WS-RESTO = FUNCTION MOD(WS-SOMA, 11)
    COMPUTE WS-DV-TMP = 11 - WS-RESTO
    IF WS-DV-TMP > 9
        MOVE 0 TO WS-DV
    ELSE
        MOVE WS-DV-TMP TO WS-DV
    END-IF.

*> --------------------------------------------------------------------
7000-RESUMO.
    DISPLAY " "
    DISPLAY "=== RESUMO DO DIA ==="
    DISPLAY "Transacoes aprovadas ..: " WS-QTD-APROV
    DISPLAY "Transacoes rejeitadas .: " WS-QTD-REJ
    MOVE WS-TOT-TARIFAS TO WS-VALOR-ED
    DISPLAY "Tarifas arrecadadas ...: R$ " WS-VALOR-ED
    MOVE WS-TOT-RENDIM TO WS-VALOR-ED
    DISPLAY "Rendimento poupanca ...: R$ " WS-VALOR-ED
    MOVE WS-TOT-JUROS TO WS-VALOR-ED
    DISPLAY "Juros cheque especial .: R$ " WS-VALOR-ED.
