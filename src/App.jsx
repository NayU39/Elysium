import { useEffect, useRef } from 'react'
import './App.css'
import CosmicBackground from './components/CosmicBackground'
import ImageCluster from './components/ImageCluster'
import TextContent from './components/TextContent'
import { useState } from 'react'
import { Story } from 'inkjs'

function App() {
  const hudRef = useRef(null)
  // 严格模式下的加载防抖标记
  const storyLoaded = useRef(false)
  // 故事状态
  const [story, setStory] = useState(null)
  const [lines, setLines] = useState([])
  const [choices, setChoices] = useState([])
  const [metaData, setMetaData] = useState({ title: '', subtitle: '' })
  const [currentChapter, setCurrentChapter] = useState(1)
  const mainContentRef = useRef(null)
  const [isAtEnding, setIsAtEnding] = useState(false)
  const lastLineRef = useRef(null)
  // 切章后抑制一次自动滚动
  const suppressAutoScrollRef = useRef(false)

  useEffect(() => {
    const coordsElement = hudRef.current
    if (coordsElement) {
      coordsElement.textContent = 'X:0.0000 // Y:0.0000 // Z:0.0000'
      let lastUpdateTime = 0
      const throttleDelay = 100

      function updateCoordinates(event) {
        const currentTime = Date.now()
        if (currentTime - lastUpdateTime > throttleDelay) {
          const x = (event.clientX + Math.random()).toFixed(4)
          const y = (event.clientY + Math.random()).toFixed(4)
          const z = (Math.random() * 200 - 100).toFixed(4)
          coordsElement.textContent = `X:${x} // Y:${y} // Z:${z}`
          lastUpdateTime = currentTime
        }
      }

      window.addEventListener('mousemove', updateCoordinates)
      return () => window.removeEventListener('mousemove', updateCoordinates)
    }
  }, [])



  // 加载故事 JSON 并初始化 Story（支持多章节）
  useEffect(() => {
    // 严格模式二次执行保护：若已执行则跳过
    if (storyLoaded.current) return
    storyLoaded.current = true

    async function loadStory() {
      try {
        const res = await fetch(`/story/chapter${currentChapter}.json`)
        const json = await res.json()
        const inkStory = new Story(json)
        setStory(inkStory)
      } catch (err) {
        console.error('加载故事失败:', err)
      }
    }
    loadStory()
  }, [currentChapter])

  function loadChapter(chapterNumber) {
    // 允许下个章节的 effect 再次执行
    storyLoaded.current = false
    setCurrentChapter(chapterNumber)
    setLines([])
    setChoices([])
    setMetaData({ title: '', subtitle: '' })
    setStory(null)
    setIsAtEnding(false)
    suppressAutoScrollRef.current = true
    if (mainContentRef.current) { mainContentRef.current.scrollTop = 0 }
  }

  function continueStory() {
    if (!story) return

    setIsAtEnding(false)

    const newLines = []
    const newMeta = { ...metaData }

    while (story.canContinue) {
      const text = story.Continue().trim()
      const currentTags = story.currentTags ? [...story.currentTags] : []

      // 解析标签，更新元数据
      for (const tag of currentTags) {
        if (typeof tag !== 'string') continue
        const normalized = tag.trim()
        if (normalized.startsWith('TITLE:')) {
          newMeta.title = normalized.slice('TITLE:'.length).trim()
        } else if (normalized.startsWith('SUBTITLE:')) {
          newMeta.subtitle = normalized.slice('SUBTITLE:'.length).trim()
        }
        // STYLE: 系列标签直接附在行的 tags 上，由渲染层处理
      }

      if (text) {
        newLines.push({ text, tags: currentTags })
      }
    }

    // 更新可选项
    const newChoices = (story.currentChoices || []).map(c => ({ index: c.index, text: c.text }))

    // 只在此次推进中生成的新行附加到已有行末尾
    setLines(prev => [...prev, ...newLines])
    setChoices(newChoices)
    setMetaData(newMeta)

    // 是否到达结局（无可继续、无选择）
    setIsAtEnding(!story.canContinue && newChoices.length === 0)
  }

  function chooseChoice(index) {
    if (!story) return
    try {
      setIsAtEnding(false)
      story.ChooseChoiceIndex(index)
      continueStory()
    } catch (e) {
      console.error('选择处理失败:', e)
    }
  }

  // 当 story 初始化后，自动开始一次推进
  useEffect(() => {
    if (story) {
      continueStory()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story])

  // 智能滚动：仅在 lines 变化后，平滑滚动到新文本的开头（使用 nearest，避免滚过头）
  useEffect(() => {
    const container = mainContentRef.current
    const target = lastLineRef.current
    if (!container || !target) return
    if (suppressAutoScrollRef.current) { suppressAutoScrollRef.current = false; return }
    target.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [lines])

  return (
    <>
      <div className="hud-layer">
        <div className="hud-coordinates" ref={hudRef}></div>
      </div>

      <div className="world-container">
        <CosmicBackground />

        <div className="content-container">
          <ImageCluster />
          <main ref={mainContentRef} className="main-content" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
            <TextContent title={metaData.title} subtitle={metaData.subtitle} lines={lines} choices={choices} onChoose={chooseChoice} lastLineRef={lastLineRef} />
            {isAtEnding && (
              <div className="dialogue-options">
                <a onClick={() => loadChapter(currentChapter + 1)}>下一章</a>
              </div>
            )}
          </main>
        </div>

        <div className="abstract-lines">
          <div className="wave-form"></div>
          <div className="thread-of-fate"></div>
          <div className="thread-of-fate"></div>
          <div className="thread-of-fate"></div>
        </div>
      </div>
    </>
  )
}

export default App
