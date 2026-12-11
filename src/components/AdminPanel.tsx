import { ArrowLeft, ExternalLink, ShieldCheck } from "lucide-react";
import { configuration } from "../services/catalog";
export function AdminPanel({ onBack }: { onBack: () => void }) {
  let url = "";
  try {
    url = configuration().adminUrl;
  } catch {
    /* Configuração inválida não habilita acesso. */
  }
  return (
    <main id="main" className="container admin-main">
      <button className="text-button" onClick={onBack}>
        <ArrowLeft size={16} />
        Voltar ao catálogo
      </button>
      <h1 tabIndex={-1}>Administração do catálogo</h1>
      <div className="prototype-notice">
        <ShieldCheck aria-hidden="true" />
        <div>
          <strong>Acesso restrito a administradores autorizados</strong>
          <p>
            A administração é realizada no Google Apps Script, com login Google
            institucional e autorização individual verificada no servidor. As
            permissões das aplicações de destino permanecem independentes.
          </p>
        </div>
      </div>
      {url ? (
        <p className="admin-access">
          <a
            className="primary-button"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Entrar na administração Google <ExternalLink size={16} />
            <span className="sr-only">(abre em nova aba)</span>
          </a>
        </p>
      ) : (
        <p className="status-message" role="status">
          Administração ainda não configurada. É necessário implantar o projeto
          administrativo e definir VITE_ADMIN_URL. Nenhuma gravação está
          disponível neste portal.
        </p>
      )}
    </main>
  );
}
