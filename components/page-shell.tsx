import Link from "next/link";
import type { ReactNode } from "react";

export function PageShell({ children }: { children: ReactNode }) {
  return <><div className="notice">ДЕМОНСТРАЦИОННЫЙ ПРОЕКТ <span>✳</span> ДАННЫЕ И ЦЕНЫ ПРИВЕДЕНЫ ДЛЯ ПРИМЕРА</div><header className="header wrap"><Link className="logo" href="/" aria-label="BRAVA — на главную">brava<span>✳</span></Link><nav aria-label="Основная навигация"><Link href="/services">Услуги</Link><Link href="/barbers">Мастера</Link><Link href="/contacts">Контакты</Link></nav><Link className="header-cta" href="/booking">Записаться <span>↗</span></Link></header><main>{children}</main><footer className="sub-footer"><div className="wrap sub-footer-inner"><Link className="logo" href="/">brava<span>✳</span></Link><span>МЕСТО ДЛЯ СВОИХ</span><Link href="/">НА ГЛАВНУЮ ↗</Link><span>© BRAVA 2026</span></div></footer></>;
}

