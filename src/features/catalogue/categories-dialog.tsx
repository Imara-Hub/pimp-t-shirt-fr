'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Button, HStack, Spinner, Stack, Text } from '@chakra-ui/react';
import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { ViewDialog } from '@/components/dialog-shell';
import { ErrorAlert } from '@/components/error-alert';
import { FormDialog } from '@/components/form-dialog';
import { TextField } from '@/components/form/fields';
import { notifySaved } from '@/components/toaster';
import type { CategoriesQuery } from '@/gql/graphql';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useT } from '@/lib/i18n/i18n';
import { categorySchema } from '@/lib/validation/catalogue';
import {
  CategoriesDocument,
  CreateCategoryDocument,
  ProductsDocument,
  UpdateCategoryDocument,
} from './documents';

type Category = CategoriesQuery['categories'][number];

/** Every category, switched-off ones too: add, rename, switch off or on. A category is never deleted. */
export function CategoriesDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const { data, error } = useQuery(CategoriesDocument, { variables: { includeInactive: true } });
  const [naming, setNaming] = useState<{ category?: Category } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [update] = useMutation(UpdateCategoryDocument, { refetchQueries: [CategoriesDocument, ProductsDocument] });

  async function toggle(category: Category) {
    setFailure(null);
    try {
      await update({ variables: { id: category.id, input: { active: !category.active } } });
      notifySaved(t('toast.saved', { name: category.name }));
    } catch (problem) {
      setFailure(readGraphQLError(problem).message);
    }
  }

  if (naming) return <CategoryNameDialog category={naming.category} onClose={() => setNaming(null)} />;

  return (
    <ViewDialog
      title={t('categories.title')}
      description={t('categories.description')}
      onClose={onClose}
      footer={
        <Button onClick={() => setNaming({})} fontWeight="bold">
          <Plus />
          {t('categories.add')}
        </Button>
      }
    >
      <ErrorAlert message={failure ?? (error ? readGraphQLError(error).message : null)} />
      {!data ? (
        !error && <Spinner />
      ) : data.categories.length === 0 ? (
        <Stack gap="1">
          <Text fontWeight="semibold">{t('categories.empty')}</Text>
          <Text color="fg.muted">{t('categories.addFirst')}</Text>
        </Stack>
      ) : (
        <Stack gap="2">
          {data.categories.map((category) => (
            <HStack key={category.id} gap="2" borderWidth="1px" borderColor="border.muted" borderRadius="lg" padding="3">
              <Text fontWeight="semibold" flex="1" color={category.active ? undefined : 'fg.muted'}>
                {category.name}
              </Text>
              {!category.active && <Badge variant="outline">{t('categories.off')}</Badge>}
              <Button
                size="xs"
                variant="ghost"
                aria-label={t('categories.rename', { name: category.name })}
                onClick={() => setNaming({ category })}
              >
                <Pencil />
              </Button>
              <Button size="xs" variant="outline" onClick={() => void toggle(category)}>
                {category.active ? t('categories.switchOff') : t('categories.switchOn')}
              </Button>
            </HStack>
          ))}
          <Text fontSize="sm" color="fg.muted">
            {t('categories.offHint')}
          </Text>
        </Stack>
      )}
    </ViewDialog>
  );
}

const FIELDS = ['name'] as const;

/** Adds a category, or renames `category` when given. */
function CategoryNameDialog({ category, onClose }: { category?: Category | undefined; onClose: () => void }) {
  const t = useT();
  const [name, setName] = useState(category?.name ?? '');
  const errors = useFormErrors(FIELDS);
  const refetchQueries = [CategoriesDocument, ProductsDocument];
  const [create, creating] = useMutation(CreateCategoryDocument, { refetchQueries });
  const [update, updating] = useMutation(UpdateCategoryDocument, { refetchQueries });

  async function submit() {
    const parsed = categorySchema.safeParse({ name });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const saved = await errors.attempt(() =>
      category
        ? update({ variables: { id: category.id, input: parsed.data } })
        : create({ variables: { input: parsed.data } }),
    );
    if (!saved) return;
    notifySaved(t(category ? 'toast.saved' : 'toast.added', { name: parsed.data.name }));
    onClose();
  }

  return (
    <FormDialog
      onClose={onClose}
      title={category ? t('categories.rename', { name: category.name }) : t('categories.add')}
      submitLabel={category ? t('common.saveChanges') : t('categories.add')}
      loading={creating.loading || updating.loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <TextField
        label={t('common.name')}
        name="name"
        placeholder={t('categories.nameExample')}
        value={name}
        onChange={setName}
        error={errors.fieldErrors.name}
      />
    </FormDialog>
  );
}
