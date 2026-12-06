import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function ReportContent({ text }: { text: string }) {
  return (
    <div className="report-content">
      <ReactMarkdown skipHtml disallowedElements={["img"]} remarkPlugins={[remarkGfm]}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
