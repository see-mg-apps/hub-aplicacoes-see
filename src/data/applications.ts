import type { Application } from "../types";
export const initialApplications: Application[] = [
  {
    id: "painel-bugs",
    name: "Painel de Bugs",
    description:
      "Registro e acompanhamento de erros, solicitações de correção e andamento dos atendimentos relacionados ao Sistema Caixa Escolar.",
    category: "Suporte e Tecnologia",
    icon: "bug",
    url: "https://script.google.com/a/macros/educacao.mg.gov.br/s/AKfycbx7i81Ktq7tA8OUGPbR53ue8laP36k7VSG9AdpjDT9wMW_UhYOZDH_6RGVXbZ1JUThbwQ/exec",
    environment: "Produção",
    active: true,
    order: 1,
  },
  {
    id: "painel-itens",
    name: "Painel de Itens",
    description:
      "Solicitação, análise e acompanhamento de cadastros de itens utilizados no Sistema Caixa Escolar.",
    category: "Gestão e Cadastros",
    icon: "boxes",
    url: "https://script.google.com/a/macros/educacao.mg.gov.br/s/AKfycbxJdUniPk5PsaCN_uNcn-aZXhWTujZtxrlwxUoM7REoXe-6WpOzEezZOLfMnd14htlGHA/exec",
    environment: "Produção",
    active: true,
    order: 2,
  },
  {
    id: "melhorias-sgd",
    name: "Solicitações de Melhoria do SGD",
    description:
      "Registro e acompanhamento de solicitações de melhorias e aperfeiçoamentos do Sistema de Gestão Descentralizada.",
    category: "Suporte e Tecnologia",
    icon: "school",
    url: "https://script.google.com/a/macros/educacao.mg.gov.br/s/AKfycbwP78__6R15KpVXq7Frw8-6aHKW3q8fv0TuTLOrD2Re6QgK1zRlbuxBoQIqRoKyhNJv/exec?pli=1",
    environment: "Produção",
    active: true,
    order: 3,
  },
  {
    id: "criacao-contas",
    name: "Criação de Contas",
    description:
      "Ferramenta de apoio ao processo de criação e gerenciamento de contas vinculadas às atividades do Sistema Caixa Escolar.",
    category: "Gestão e Cadastros",
    icon: "users",
    url: "https://script.google.com/a/macros/educacao.mg.gov.br/s/AKfycbxJBUfEIFDvaaWBfnrJ6TkPuZ8ZSU6nMzNOA0KARYJRwv_c7N9k2t-wfNq4dLGbLgNKCg/exec",
    environment: "Produção",
    active: true,
    order: 4,
  },
  {
    id: "repasses-sgd",
    name: "Repasses SGD",
    description:
      "Processamento e conciliação de repasses financeiros, identificação de novos pagamentos e geração de arquivos para importação no SGD.",
    category: "Gestão Financeira",
    icon: "banknote",
    url: "https://script.google.com/a/macros/educacao.mg.gov.br/s/AKfycbyBC-FLjrJuIdSjyoRMVByVaJyPQTqOw-A1CoVv2CF-tNPa8kOR_9SL2aODXu38efPc1w/exec",
    environment: "Produção",
    active: true,
    order: 5,
  },
  {
    id: "painel-gerencial-caixa-escolar",
    name: "Painel Gerencial — Caixa Escolar",
    description:
      "Acompanhe indicadores financeiros, planejamento, contratações e prestação de contas do Sistema Caixa Escolar, com consultas por escola, SRE e fornecedores.",
    category: "Gestão e Indicadores",
    icon: "dashboard",
    url: "https://script.google.com/a/macros/educacao.mg.gov.br/s/AKfycbxvTIRj119MD4h1y7ueBxa-oTYqJ9BtiUYrBYQC74dQGOW6LFT6SVBJBS3u96rvET2T/exec",
    environment: "Produção",
    active: true,
    order: 6,
  },
];
