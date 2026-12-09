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
import { type ReactNode } from "react";

import { EclipseBoot } from "@/components/eclipse/EclipseBoot";
import { PwaShell } from "@/components/pwa/PwaShell";
import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="eclipse-welcome eclipse-root">
      <div className="eclipse-welcome-aurora" aria-hidden />
      <div className="eclipse-welcome-content">
        <div className="eclipse-panel mx-auto max-w-md text-center">
          <p className="eclipse-kicker">Eclipse</p>
          <h1 className="eclipse-title">404</h1>
          <h2 className="mt-2 text-xl font-semibold text-foreground">Page not found</h2>
          <p className="eclipse-sub">
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Tip: Ctrl/Cmd+K opens the Eclipse command palette when you&apos;re signed in.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link
              to="/app"
              className="pressable bg-gold inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-bold text-primary-foreground shadow-glow"
            >
              Go home
            </Link>
            <Link
              to="/lookup"
              className="pressable inline-flex min-h-11 items-center justify-center rounded-lg border border-border/70 px-4 text-sm font-semibold text-foreground"
            >
              Lookup
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="armory-scroll grid h-dvh place-items-center overflow-auto bg-background pt-(--safe-top)">
      <div className="panel-ascended edge-lit max-w-md p-6 text-center sm:p-9">
        <h1 className="text-xl font-semibold text-gold">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="pressable bg-gold inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-bold text-primary-foreground"
          >
            Try again
          </button>
          <a
            href="/"
            className="pressable inline-flex min-h-11 items-center justify-center rounded-lg border border-input bg-background px-4 text-sm font-semibold text-foreground hover:border-primary"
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
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      { name: "theme-color", content: "#c9a227" },
      { name: "color-scheme", content: "dark" },
      { name: "application-name", content: "Forever Armory Eclipse" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Armory Eclipse" },
      { name: "format-detection", content: "telephone=no" },
      { name: "foreverdb-verify", content: "dev-0454" },
      { title: "Forever Armory Eclipse" },
      {
        name: "description",
        content:
          "World of Warcraft Forever companion — armory, talents, Intelligence, and warband social.",
      },
      { property: "og:title", content: "Forever Armory Eclipse" },
      {
        property: "og:description",
        content:
          "World of Warcraft Forever companion — armory, talents, Intelligence, and warband social.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/icons/favicon-32.png" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="fa-app-body">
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
      <PwaShell>
        <EclipseBoot />
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
      </PwaShell>
    </QueryClientProvider>
  );
}
