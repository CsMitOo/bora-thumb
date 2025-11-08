# Regras de Desenvolvimento e Pilha de Tecnologia

Este documento descreve a pilha de tecnologia (Tech Stack) e as regras de uso de bibliotecas para garantir a consistência e manutenibilidade do projeto.

## 1. Visão Geral da Pilha de Tecnologia

*   **Framework:** React (v19) utilizando TypeScript para tipagem estrita.
*   **Build Tool:** Vite.
*   **Estilização:** Tailwind CSS é usado para todos os estilos, layouts e responsividade.
*   **Backend de IA:** Google Gemini API (`@google/genai`) é a biblioteca principal para geração de imagens (via Imagen) e composição de texto sobre imagens (via Gemini Multimodal).
*   **Manipulação de Imagem (Cliente):** O Canvas API nativo é usado para tarefas como composição de logo e recorte de imagem.
*   **Download do Editor:** A biblioteca `html-to-image` (instalada via npm) é usada especificamente para capturar e baixar o conteúdo do painel de pré-visualização interativo no modo 'Usar Imagem Pronta'.
*   **Estrutura:** Aplicação de página única (SPA) com componentes funcionais e hooks.
*   **Ícones:** O pacote `lucide-react` deve ser usado para novos ícones, embora alguns ícones existentes estejam definidos localmente como SVGs em `App.tsx`.

## 2. Regras de Uso de Bibliotecas e Arquitetura

1.  **Lógica de IA e Serviços:** Todas as chamadas de API para o Gemini (geração, composição de texto, teste de chave) devem ser encapsuladas e residir exclusivamente no arquivo `services/geminiService.ts`.
2.  **Estilo:** Use classes do Tailwind CSS para toda a estilização. Evite estilos inline, exceto para propriedades dinâmicas essenciais (como posicionamento `top` e `left` no editor interativo).
3.  **Estrutura de Arquivos:** Mantenha a convenção de colocar componentes reutilizáveis em `src/components/` e as visualizações principais em `src/pages/` (embora atualmente a aplicação seja centralizada em `App.tsx`).
4.  **Manipulação de Imagem:**
    *   Para o modo 'Gerar com IA', a manipulação de texto e imagem é feita pelo Gemini (`@google/genai`).
    *   Para o modo 'Usar Imagem Pronta', a manipulação de texto é feita via DOM/CSS no componente `PreviewPanel`, e o download é realizado por `html-to-image`.
5.  **Dependências:** Priorize a simplicidade. Não adicione novas dependências sem uma necessidade clara e justificada.