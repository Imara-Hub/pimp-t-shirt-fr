import { Flex, Skeleton, Stack, Text } from "@chakra-ui/react";
import type { LucideIcon } from "lucide-react";

/** One headline number with its icon and a hint; a placeholder until `value` arrives. */
export function StatTile({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: string | undefined | false;
  hint: string;
}) {
  return (
    <Stack
      gap="3"
      padding={{ base: "4", md: "5" }}
      borderRadius="2xl"
      background="bg"
      borderWidth="1px"
      borderColor="border.muted"
      boxShadow="xs"
    >
      <Flex
        width="9"
        height="9"
        alignItems="center"
        justifyContent="center"
        borderRadius="lg"
        background="brand.subtle"
        color="brand.solid"
      >
        <Icon size={18} />
      </Flex>
      <Stack gap="0.5">
        <Text fontSize="sm" color="fg.muted">
          {label}
        </Text>
        {value ? (
          <Text
            fontSize={{ base: "xl", md: "2xl" }}
            fontWeight="bold"
            letterSpacing="tight"
            data-testid={`stat-${label}`}
          >
            {value}
          </Text>
        ) : (
          <Skeleton height="8" width="24" />
        )}
        <Text fontSize="xs" color="fg.subtle">
          {hint}
        </Text>
      </Stack>
    </Stack>
  );
}
