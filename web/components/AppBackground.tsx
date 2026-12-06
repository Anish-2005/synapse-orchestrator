export function AppBackground() {
  return (
    <div className="app-background" aria-hidden="true">
      <svg className="app-background-lines" viewBox="0 0 880 450" fill="none" focusable="false">
        <g stroke="currentColor" strokeWidth="1">
          <path d="M900 28H644c-56 0-92 34-92 90v15c0 38-26 64-64 64H386c-61 0-101 40-101 100v5c0 45-30 75-75 75H72" />
          <path d="M900 50H647c-43 0-73 28-73 71v12c0 51-34 86-85 86H389c-48 0-82 31-82 78v5c0 58-40 97-98 97H103" />
          <path d="M900 72H649c-30 0-53 21-53 52v10c0 62-43 107-105 107H392c-36 0-63 23-63 57v3c0 72-47 120-118 120H144" />
          <path d="M898 94H653c-20 0-35 13-35 33v8c0 76-52 128-128 128H394c-23 0-43 14-43 35v3c0 85-56 142-140 142h-28" />
          <path d="M880 160H752c-38 0-58 19-58 55v32c0 34-22 56-56 56h-64" opacity=".68" />
          <path d="M880 180H755c-25 0-41 12-41 36v31c0 46-29 76-76 76h-43" opacity=".68" />
          <circle cx="552" cy="130" r="3.3" />
          <circle cx="618" cy="133" r="3.3" />
          <circle cx="714" cy="238" r="3.3" />
          <circle cx="574" cy="303" r="3.3" />
          <circle cx="728" cy="72" r="3.3" />
        </g>
      </svg>
      <svg className="app-background-arcs" viewBox="0 0 450 335" fill="none" focusable="false">
        <g stroke="currentColor" strokeWidth="1">
          <circle cx="32" cy="334" r="166" />
          <circle cx="32" cy="334" r="195" />
          <circle cx="32" cy="334" r="224" />
          <path d="M32 110h51m-3-4v8M198 334h77" opacity=".75" />
        </g>
      </svg>
    </div>
  );
}
