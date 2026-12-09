import { CopyButton } from "./CopyButton";

export function RunIdCopy({ id }: { id: string }) {
  return <CopyButton text={id} label="Copy run ID" title="Copy full run ID" />;
}
