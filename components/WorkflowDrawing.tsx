export function WorkflowDrawing() {
  return (
    <svg className="workflow-drawing" viewBox="0 0 460 228" fill="none" aria-hidden="true">
      <g className="drawing-guides">
        <path d="M26 48h408M26 113h408M26 178h408M78 30v166M230 30v166M382 30v166" />
        <path d="M26 38v20m-10-10h20m388 120v20m-10-10h20" />
      </g>
      <path className="drawing-path" d="M103 113h35c31 0 26-65 57-65h12M103 113h104m-104 0h35c31 0 26 65 57 65h12M253 48h12c31 0 26 65 57 65h35M253 113h104m-104 65h12c31 0 26-65 57-65h35" />
      <g className="drawing-nodes">
        <rect x="52" y="88" width="51" height="50" rx="9" />
        <rect x="207" y="29" width="46" height="38" rx="7" />
        <rect x="207" y="94" width="46" height="38" rx="7" />
        <rect x="207" y="159" width="46" height="38" rx="7" />
        <rect x="357" y="88" width="51" height="50" rx="25" />
      </g>
      <g className="drawing-details">
        <path d="M70 105h16m-16 8h16m-16 8h10M220 48h20m-16-5v10m12-10v10M220 113h20m-16-5v10m12-10v10M220 178h20m-16-5v10m12-10v10" />
        <path className="drawing-check" d="m374 113 5.5 5.5 10.5-12" />
      </g>
      <circle cx="166" cy="86" r="3.5" className="drawing-point" />
      <circle cx="294" cy="140" r="3.5" className="drawing-point" />
    </svg>
  );
}
