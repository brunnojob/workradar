import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { RF } from "@/lib/rf";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "WorkRadar — RF Soluções Offshore | Elétricas" },
      { name: "description", content: "Radar de captação B2B e abordagens comerciais da RF Soluções Offshore | Elétricas." },
      { name: "author", content: "Lovable" },
      { property: "og:title", content: "WorkRadar — RF Soluções" },
      { property: "og:description", content: "Radar de captação B2B e abordagens comerciais da RF Soluções Offshore | Elétricas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <div className="flex min-h-screen flex-col font-sans">
        <header className="sticky top-0 z-[1000] border-b border-border bg-background/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1500px] items-center gap-6 px-4 py-2.5">
            <Link to="/" className="flex items-center gap-2">
              <span className="relative flex size-7 items-center justify-center rounded-full border border-primary/60">
                <span className="size-2 animate-pulse rounded-full bg-primary" />
              </span>
              <span className="font-mono text-sm font-semibold tracking-widest text-primary">WORKRADAR</span>
            </Link>
            <nav className="flex gap-1 text-sm">
              <Link to="/" activeOptions={{ exact: true }} className="rounded px-3 py-1 text-muted-foreground hover:text-foreground" activeProps={{ className: "bg-muted text-foreground" }}>Radar</Link>
              <Link to="/pipeline" className="rounded px-3 py-1 text-muted-foreground hover:text-foreground" activeProps={{ className: "bg-muted text-foreground" }}>Pipeline</Link>
            </nav>
            <div className="ml-auto hidden text-right md:block">
              <p className="text-xs font-semibold">{RF.nome}</p>
              <p className="font-mono text-[10px] text-muted-foreground">CNPJ {RF.cnpj} · {RF.telefone}</p>
            </div>
          </div>
        </header>
        <main className="flex-1">
          <Outlet />
        </main>
        <footer className="border-t border-border bg-card/50">
          <div className="mx-auto grid max-w-[1500px] gap-3 px-4 py-5 text-xs text-muted-foreground md:grid-cols-2">
            <div>
              <p className="font-semibold text-foreground">{RF.nome}</p>
              <p className="font-mono">CNPJ {RF.cnpj} | {RF.enderecoCurto} | {RF.telefone} | {RF.email}</p>
            </div>
            <p>
              <span className="font-semibold text-primary">LGPD · </span>
              Base legal: legítimo interesse B2B (art. 7º, IX). Coletamos apenas dados empresariais públicos (OpenStreetMap, Google Places e Receita Federal). Qualquer empresa pode pedir exclusão — cada registro tem o botão "Opt-out / Excluir".
            </p>
          </div>
        </footer>
      </div>
      <Toaster theme="dark" />
    </QueryClientProvider>
  );
}
