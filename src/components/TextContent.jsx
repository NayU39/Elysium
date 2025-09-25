export default function TextContent({ title, subtitle, lines, choices, onChoose, lastLineRef }) {
  return (
    <div className="text-content">
      <h1 data-glitch-text={title}>{title}</h1>
      <p className="subtitle">{subtitle}</p>
      {lines.map((line, index) => {
        const isLast = index === lines.length - 1
        return (
          <p key={index} ref={isLast ? lastLineRef : null}>
            {Array.isArray(line.tags) && line.tags.includes('STYLE: highlight') ? (
              <span className="highlight">{line.text}</span>
            ) : (
              line.text
            )}
          </p>
        )
      })}
      <div className="dialogue-options">
        {choices.map((choice) => (
          <a key={choice.index} onClick={() => onChoose(choice.index)}>{choice.text}</a>
        ))}
      </div>
    </div>
  )
} 