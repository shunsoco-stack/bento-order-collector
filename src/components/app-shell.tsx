"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useCollectorSession } from "./collector-provider";
import { Icon, type IconName } from "./icons";

const primary: { href: string; label: string; mobile?: string; icon: IconName }[] = [
  { href: "/", label: "今日のまとめ", mobile: "今日", icon: "home" },
  { href: "/orders", label: "注文", icon: "orders" },
  { href: "/payments", label: "代金の受け取り", mobile: "受け取り", icon: "wallet" },
  { href: "/people", label: "メンバー", icon: "users" },
  { href: "/menus", label: "メニュー", icon: "menu" },
];
const secondary: { href: string; label: string; icon: IconName }[] = [
  { href: "/backup", label: "バックアップ", icon: "backup" },
  { href: "/about", label: "このデモについて", icon: "info" },
];

function Brand() {
  return (
    <Link className="brand" href="/">
      <span className="brand-icon">
        <Icon name="menu" size={23} />
      </span>
      <span>お弁当とりまとめ</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { snapshot } = useCollectorSession();
  const isCurrent = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href + "/"));

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        本文へ移動
      </a>
      <aside className="sidebar">
        <Brand />
        <nav className="side-nav" aria-label="メイン">
          {primary.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isCurrent(item.href) ? "page" : undefined}
            >
              <Icon name={item.icon} />
              {item.label}
            </Link>
          ))}
        </nav>
        <nav className="side-nav secondary-nav" aria-label="データと情報">
          {secondary.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isCurrent(item.href) ? "page" : undefined}
            >
              <Icon name={item.icon} />
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-inner">
            <div className="mobile-brand">
              <Brand />
            </div>
            <div className="office-label">
              <Icon name="shop" size={17} />
              {snapshot?.kind === "ready" ? snapshot.data.officeName : "お弁当とりまとめ"}
            </div>
            <span className="demo-label">デモ用の架空データです</span>
            <nav className="mobile-secondary" aria-label="データと情報">
              {secondary.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  title={item.label}
                  aria-current={isCurrent(item.href) ? "page" : undefined}
                >
                  <Icon name={item.icon} />
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="main-content" id="main-content" tabIndex={-1}>
          {children}
        </main>
      </div>
      <nav className="bottom-nav" aria-label="メイン">
        {primary.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isCurrent(item.href) ? "page" : undefined}
          >
            <Icon name={item.icon} size={21} />
            {item.mobile ?? item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
