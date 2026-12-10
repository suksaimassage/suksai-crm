/**
 * DashboardPage.tsx
 *
 * Shell layout for the Suksai Thai Massage CRM (redesign "Renew - Screens").
 *
 *   ┌──────────────────────────────────────────────┐
 *   │ Header: dark bar (logo · menu · lang · user) │
 *   │         + breadcrumb row                     │
 *   ├──────────────────────────────────────────────┤
 *   │ <Outlet /> — child route, full width         │
 *   ├──────────────────────────────────────────────┤
 *   │ Footer — legal links                         │
 *   └──────────────────────────────────────────────┘
 *
 * No sidebar: the role-filtered menu lives in the header (DashboardHeader).
 * Theme switching moved to the user menu.
 */

import { useTranslation } from 'react-i18next';
import { Outlet, Link, useRouterState } from '@tanstack/react-router';

import { useUserStore } from '@app/stores/useUserStore';
import { useSidebarNavigation } from '@infra/hooks/useSidebarNavigation';
import type { SupportedLanguage } from '@infra/i18n';
import { loadNamespaces } from '@infra/i18n/namespace-loader';
import { getNamespacesByRoute, DASHBOARD_NS } from '@infra/i18n/namespace-resolver';
import { DashboardHeader } from './DashboardHeader';
import {
  StyledShellRoot,
  StyledMainContent,
  StyledDashboardFooter,
  StyledDashboardFooterCopyright,
  StyledDashboardFooterLinks,
} from './DashboardPage.styles';

const resolveCurrentLabel = (labels: Record<string, string>, pathname: string): string => {
  const match = Object.entries(labels).find(([key]) => pathname.startsWith(key));
  return match?.[1] ?? '';
};

// ─── Component ───────────────────────────────────────────────────────────────

export const DashboardPage: React.FC = () => {
  const { i18n } = useTranslation('common');
  const { t: tDash } = useTranslation('dashboard');
  const currentLang: SupportedLanguage = i18n.language.startsWith('es') ? 'es' : 'en';

  const BREADCRUMB_LABELS = {
    '/dashboard/overview': tDash('breadcrumbs.overview'),
    '/dashboard/agenda': tDash('breadcrumbs.agenda'),
    '/dashboard/clientes': tDash('breadcrumbs.clientes'),
    '/dashboard/rituales': tDash('breadcrumbs.rituales'),
    '/dashboard/terapeutas': tDash('breadcrumbs.terapeutas'),
    '/dashboard/caja': tDash('breadcrumbs.caja'),
    '/dashboard/informes': tDash('breadcrumbs.informes'),
    '/dashboard/ajustes': tDash('breadcrumbs.ajustes'),
    '/dashboard/centros': tDash('breadcrumbs.centros'),
  } as const;

  const user = useUserStore((s) => s.user);
  const navGroups = useSidebarNavigation();

  const { location } = useRouterState();
  const currentLabel = resolveCurrentLabel(BREADCRUMB_LABELS, location.pathname);

  const handleChangeLang = (lang: SupportedLanguage) => {
    // Include the 'dashboard' shell namespace (header) so switching language on a
    // leaf route (whose page namespace omits 'dashboard') does not re-break the
    // shell chrome in the target language. Load BEFORE changeLanguage so the new
    // bundle is present.
    const namespaces = [...new Set([...getNamespacesByRoute(location.pathname), DASHBOARD_NS])];
    void loadNamespaces(i18n, lang, namespaces).then(() => {
      void i18n.changeLanguage(lang).then(() => {
        document.documentElement.setAttribute('lang', lang);
      });
    });
  };

  const initials = user
    ? [user.nombre.charAt(0), user.apellidos.charAt(0)].filter(Boolean).join('').toUpperCase() ||
      'NA'
    : 'NA';

  const displayName = user
    ? [user.nombre, user.apellidos].filter(Boolean).join(' ').trim() || 'Naree A.'
    : 'Naree A.';

  const roleLabel =
    user == null
      ? tDash('userRole.recepcion')
      : user.roles.includes('superadmin')
        ? tDash('userRole.suksai')
        : user.roles.includes('recepcionista')
          ? tDash('userRole.recepcion')
          : user.roles.includes('masajista')
            ? tDash('userRole.terapeuta')
            : tDash('userRole.recepcion');

  return (
    <StyledShellRoot>
      <DashboardHeader
        groups={navGroups}
        pathname={location.pathname}
        currentLabel={currentLabel}
        initials={initials}
        displayName={displayName}
        roleLabel={roleLabel}
        currentLang={currentLang}
        onChangeLang={handleChangeLang}
      />

      <StyledMainContent>
        <Outlet />
      </StyledMainContent>

      <StyledDashboardFooter role="contentinfo">
        <StyledDashboardFooterCopyright>{tDash('footer.copyright')}</StyledDashboardFooterCopyright>
        <StyledDashboardFooterLinks>
          <Link to="/legal/terminos-uso">{tDash('footer.termsLink')}</Link>
          <Link to="/legal/privacidad">{tDash('footer.privacyLink')}</Link>
        </StyledDashboardFooterLinks>
      </StyledDashboardFooter>
    </StyledShellRoot>
  );
};
