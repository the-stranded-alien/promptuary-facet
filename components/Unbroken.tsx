/** Keeps names such as GPT-Ada and P-256 on one line in large headlines. */
export function Unbroken({ children }: { children: string }) {
  return <>{children.split(/(\b[A-Z][A-Z0-9]{0,4}-[\w.]{1,8}\b)/).map((part, i) => (i % 2 ? <span key={i} style={{ whiteSpace: "nowrap" }}>{part}</span> : part))}</>;
}
