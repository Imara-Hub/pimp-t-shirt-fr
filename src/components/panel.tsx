import { Card, Heading } from "@chakra-ui/react";
import type { ReactNode } from "react";

/** A titled card on the dashboard and the reports, with an optional link or button on the right. */
export function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card.Root borderRadius="2xl" borderColor="border.muted" boxShadow="xs">
      <Card.Header
        flexDirection="row"
        alignItems="center"
        justifyContent="space-between"
        paddingBottom="3"
      >
        <Heading size="md">{title}</Heading>
        {action}
      </Card.Header>
      <Card.Body paddingTop="0">{children}</Card.Body>
    </Card.Root>
  );
}
