import { IconGitBranch } from "./icons";

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark"><IconGitBranch width={20} height={20} /></span>
      <span>Synapse</span>
    </span>
  );
}
