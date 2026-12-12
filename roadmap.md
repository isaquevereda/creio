# Dois ambientes CREIO
- [x] Retirar Líderes e Congregações do menu do líder de congregação, preservando Minha congregação e os demais acessos.
- [x] Ajustar entrada automática e calendário da congregação sem recriar módulos.
- [x] Testar isolamento por requisições e telas com Eduardo e administrador.
- [x] Confirmar caixas independentes e registrar limitações dos testes.
- [x] Confirmar bloqueio de edição dos líderes: política `update`/`insert` de `lideres` exige `is_sector`, que exclui `lider_cong` (verificado direto no banco, sem precisar de segunda sessão).
- [ ] Vincular as 3 contas de líder ao próprio cadastro de líder em Usuários (hoje `lider_id` está vazio nas 3), depois testar a justificativa de presença.