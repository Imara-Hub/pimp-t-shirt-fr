'use client';

import { Button, Flex, HStack, IconButton, Stack, Text, Wrap } from '@chakra-ui/react';
import { Minus, Plus, Warehouse } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { EmptyNotice } from '@/components/empty-notice';
import { SelectField } from '@/components/form/fields';
import { groupStock, type Variant } from '@/features/stock/stock';
import { useT } from '@/lib/i18n/i18n';
import { formatMoney } from '@/lib/money';
import { SIZES } from '@/lib/validation/catalogue';
import { leftToAdd, type CartLine } from './cart';
import { Tip } from '@/components/tip';

interface AddShirtDialogProps {
  /** Every shirt as the server last sent it. */
  stock: readonly Variant[];
  cart: readonly CartLine[];
  onAdd: (variant: Variant, quantity: number) => void;
  onClose: () => void;
}

/**
 * Picks a shirt for the sale step by step: the shirt, its colour, its size, how many. Only what is still on the shelf
 * (less what is already in the sale) can be picked, and the price shows as soon as the shirt is chosen.
 */
export function AddShirtDialog({ stock, cart, onAdd, onClose }: AddShirtDialogProps) {
  const [productId, setProductId] = useState('');
  const [pickedColour, setPickedColour] = useState('');
  const [pickedVariantId, setPickedVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const t = useT();

  const products = groupStock(stock.filter((variant) => leftToAdd(cart, variant) > 0));
  const product = products.find((group) => group.product.id === productId);
  // With only one choice left there is nothing to pick: it is chosen for the cashier.
  const colours = product?.colours ?? [];
  const colour = colours.length === 1 ? colours[0] : colours.find((row) => row.colour === pickedColour);
  const sizes = colour ? SIZES.flatMap((size) => (colour.sizes[size] ? [colour.sizes[size]] : [])) : [];
  const variant = sizes.length === 1 ? sizes[0] : sizes.find((candidate) => candidate.id === pickedVariantId);
  const left = variant ? leftToAdd(cart, variant) : 0;
  const count = Math.min(quantity, Math.max(left, 1));

  function pickProduct(id: string) {
    setProductId(id);
    setPickedColour('');
    setPickedVariantId('');
    setQuantity(1);
  }

  function pickColour(name: string) {
    setPickedColour(name);
    setPickedVariantId('');
    setQuantity(1);
  }

  function pickSize(id: string) {
    setPickedVariantId(id);
    setQuantity(1);
  }

  function submit() {
    if (!variant) return;
    onAdd(variant, count);
    onClose();
  }

  return (
    <FormDialog
      title={t('add.title')}
      description={t('add.hint')}
      submitLabel={variant ? t('add.submitAmount', { amount: formatMoney(variant.product.price * count) }) : t('add.submit')}
      loading={false}
      formError={null}
      onSubmit={submit}
      onClose={onClose}
    >
      {products.length === 0 ? (
        <EmptyNotice icon={Warehouse} title={t('add.empty')} />
      ) : (
        <>
          <SelectField
            label={t('add.shirt')}
            value={productId}
            onChange={pickProduct}
            searchable
            options={[
              { value: '', label: t('add.choose') },
              ...products.map((group) => ({
                value: group.product.id,
                label: `${group.product.name} · ${formatMoney(group.product.price)}`,
                description: t('add.shirtDetail', {
                  code: group.product.code,
                  colours: group.colours.map((row) => row.colour).join(', '),
                  count: stock.reduce((sum, shirt) => sum + (shirt.product.id === group.product.id ? leftToAdd(cart, shirt) : 0), 0),
                }),
              })),
            ]}
          />

          {product && (
            <Choice label={t('add.colour')}>
              {colours.map((row) => (
                <ChoiceButton key={row.colour} selected={colour === row} onClick={() => pickColour(row.colour)}>
                  {row.colour}
                </ChoiceButton>
              ))}
            </Choice>
          )}

          {colour && (
            <Choice label={t('add.size')}>
              {sizes.map((candidate) => {
                const candidateLeft = leftToAdd(cart, candidate);
                return (
                  <ChoiceButton
                    key={candidate.id}
                    selected={variant === candidate}
                    onClick={() => pickSize(candidate.id)}
                    aria-label={t('add.sizeLeft', { size: candidate.size, count: candidateLeft })}
                  >
                    <Text as="span" fontWeight="bold">
                      {candidate.size}
                    </Text>
                    <Text as="span" fontSize="xs" opacity={0.8}>
                      {t('add.left', { count: candidateLeft })}
                    </Text>
                  </ChoiceButton>
                );
              })}
            </Choice>
          )}

          {variant && (
            <Choice label={t('add.howMany')}>
              <HStack gap="3">
                <Tip label={t('add.fewer')}>
                  <IconButton size="lg" variant="outline" aria-label={t('add.fewer')} disabled={count <= 1} onClick={() => setQuantity(count - 1)}>
                    <Minus />
                  </IconButton>
                </Tip>
                <Text minWidth="8" textAlign="center" fontSize="2xl" fontWeight="bold" data-testid="add-shirt-quantity">
                  {count}
                </Text>
                <Tip label={t('add.more')}>
                  <IconButton size="lg" variant="outline" aria-label={t('add.more')} disabled={count >= left} onClick={() => setQuantity(count + 1)}>
                    <Plus />
                  </IconButton>
                </Tip>
              </HStack>
            </Choice>
          )}

          {product && (
            <Flex
              justifyContent="space-between"
              alignItems="center"
              gap="3"
              padding="4"
              borderRadius="xl"
              background="brand.subtle"
              data-testid="add-shirt-price"
            >
              <Stack gap="0">
                <Text fontSize="sm" color="fg.muted">
                  {t('add.priceEach')}
                </Text>
                <Text fontWeight="bold">{formatMoney(product.product.price)}</Text>
              </Stack>
              <Stack gap="0" textAlign="right">
                <Text fontSize="sm" color="fg.muted">
                  {variant ? `${count} × ${variant.size}` : t('add.pickSize')}
                </Text>
                <Text fontWeight="black" fontSize="2xl" color="brand.fg">
                  {formatMoney(product.product.price * (variant ? count : 1))}
                </Text>
              </Stack>
            </Flex>
          )}
        </>
      )}
    </FormDialog>
  );
}

function Choice({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack gap="2">
      <Text fontWeight="medium">{label}</Text>
      <Wrap gap="2">{children}</Wrap>
    </Stack>
  );
}

function ChoiceButton({
  selected,
  onClick,
  children,
  'aria-label': ariaLabel,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  'aria-label'?: string;
}) {
  return (
    <Button
      size="lg"
      minWidth="16"
      variant={selected ? 'solid' : 'outline'}
      aria-pressed={selected}
      aria-label={ariaLabel}
      onClick={onClick}
      flexDirection="column"
      gap="0"
      height="auto"
      paddingY="2"
    >
      {children}
    </Button>
  );
}
