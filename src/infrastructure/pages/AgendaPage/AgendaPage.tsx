import React from 'react';
import { useUserStore } from '@app/stores/useUserStore';
import { StyledAgendaMain } from './AgendaPage.styles';
import { AdminAgendaView } from './views/AdminAgendaView';
import { TherapistAgendaView } from './views/TherapistAgendaView';
import { Container, PageLayout, Section } from '@infra/components/ui/core/Layout';

/**
 * Agenda route. The view is decided by role, with no toggle:
 *  - superadmin or recepcionista (even if also masajista) → studio agenda
 *    (`AdminAgendaView`, which renders its own page heading).
 *  - masajista only → their own agenda (`TherapistAgendaView`).
 */
export const AgendaPage: React.FC = () => {
  const user = useUserStore((s) => s.user);
  const isStudioUser = (user?.roles ?? []).some((r) => r === 'superadmin' || r === 'recepcionista');

  return (
    <PageLayout>
      <Section $py="xs">
        <Container size="full" gutter="xs">
          <StyledAgendaMain>
            {isStudioUser ? <AdminAgendaView /> : <TherapistAgendaView />}
          </StyledAgendaMain>
        </Container>
      </Section>
    </PageLayout>
  );
};
