'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Flex, HStack, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { Factory } from 'lucide-react';
import { useState } from 'react';
import { PagePending } from '@/components/cursor-pages';
import { EmptyNotice } from '@/components/empty-notice';
import { LabeledSwitch } from '@/components/labeled-switch';
import { PageHeader } from '@/components/page-header';
import { MeDocument } from '@/features/auth/documents';
import { isManager } from '@/lib/access';
import { PrintJobsDocument } from './documents';
import { JobCard, JobDialog, type PrintJob } from './production-parts';
import { useT } from '@/lib/i18n/i18n';
import { PRINT_STAGES } from './stages';

/** New orders from the counter show up without reloading. */
const POLL_MS = 30_000;

export function ProductionPage() {
  const role = useQuery(MeDocument).data?.me.role;
  const t = useT();
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, error } = useQuery(PrintJobsDocument, {
    variables: { filter: { overdueOnly: overdueOnly || null } },
    pollInterval: POLL_MS,
  });
  const jobs = data?.printJobs;
  const opened = jobs?.find((job) => job.id === openId);

  return (
    <>
      <PageHeader title={t('production.title')} description={t('production.description')} />
      <Flex marginBottom="4">
        <LabeledSwitch label={t('production.overdueOnly')} checked={overdueOnly} onChange={setOverdueOnly} />
      </Flex>
      {!jobs || jobs.length === 0 ? (
        <Box background="bg" borderRadius="2xl">
          {!jobs ? (
            <PagePending error={error} />
          ) : (
            <EmptyNotice
              icon={Factory}
              title={overdueOnly ? t('production.noneOverdue') : t('production.none')}
              description={overdueOnly ? undefined : t('production.noneHint')}
            />
          )}
        </Box>
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} gap="4" alignItems="start">
          {PRINT_STAGES.map((stage) => (
            <StageColumn
              key={stage}
              title={t(`stage.${stage}`)}
              jobs={jobs.filter((job) => job.stage === stage)}
              onOpen={setOpenId}
            />
          ))}
        </SimpleGrid>
      )}
      {opened && (
        <JobDialog job={opened} showCost={role !== undefined && isManager(role)} onClose={() => setOpenId(null)} />
      )}
    </>
  );
}

function StageColumn({ title, jobs, onOpen }: { title: string; jobs: PrintJob[]; onOpen: (id: string) => void }) {
  const t = useT();
  return (
    <Stack gap="3" background="bg.muted" borderRadius="2xl" padding="3" aria-label={title} role="region">
      <HStack justifyContent="space-between" paddingX="1">
        <Text fontWeight="bold">{title}</Text>
        <Badge variant="outline">{jobs.length}</Badge>
      </HStack>
      {jobs.length === 0 ? (
        <Text fontSize="sm" color="fg.muted" paddingX="1" paddingBottom="1">
          {t('production.nothingHere')}
        </Text>
      ) : (
        jobs.map((job) => <JobCard key={job.id} job={job} onOpen={() => onOpen(job.id)} />)
      )}
    </Stack>
  );
}
