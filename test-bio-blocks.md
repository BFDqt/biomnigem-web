# Bio Block 测试指南 | Bio Block Testing Guide

## 测试用例 | Test Cases

### 1. DNA序列测试 | DNA Sequence Testing

在聊天输入框中输入以下内容：
Input the following in the chat input box:

```
请分析这个DNA序列：<dna>ATCGATCGATCG</dna>
Please analyze this DNA sequence: <dna>ATCGATCGATCG</dna>
```

**预期结果 | Expected Result**: 
- DNA序列应该显示为绿色的交互式块 | DNA sequence should display as green interactive block
- 点击可复制 | Click to copy functionality
- 整块删除功能 | Whole block deletion

### 2. 蛋白质序列测试 | Protein Sequence Testing

```
这个蛋白质的功能是什么？<protein>MKTAYIAKQRQISFVKSHFSRQLEERLGLIEVQAPILSRVGDGTQDNLSGAEKAVQVKVKALPDAQFEVVHSLAKWKRQTLGQHDFSAGEGLYTHMKALRPDEDRLSPLHSVYVDQWDWERVMGDGERQFSTLKSTVEAIWAGIKATEAAVSEEFGLAPFLPDQIHFVHSQELLSRYPDLDAKGRERAIAKDLGAVFLVGIGGKLSDGHRHDVRAPDYDDWUFTDATTVDQCCQSAYGVVFQGYRHFYAPDGVAAAFGKDQXIXIAPDMQFGVLGEAAIKRYTPIDSLSAKTAFLNTVKWATGMNYPDEKNHJGWILTTRMDVSRDHRITTVDNSSLTRGSIRIGFGAKLVADGRIVHASRGAAKRPWNGPNVQTGVVINTDGRRPVQVGSAGSTTDQFOPDGOXVGVTLPLGCGISTGMTLHAIRFGRMJGVTQNVLYENQKLIANQFNSAIGKIQDSLSSTASALGKLQDVVNQNAQALNTLVKQLSSNFGAISSVLNDILSRLDKVEAEVQIDRLITGRLQSLQTYVTQQLIRAAEIRASANLAATKMSECVLGQSKRVDFCGKGYHLMSFPQSAPHGVVFLHVTYVPAQEKNFTTAPAICHDGKAHFPREGVFVSNGTHWFVTQRNFYEPQIITTDNTFVSGNCDVVIGIVNNTVYDPLQPELDSFKEELDKYFKNHTSPDVDLGDISGINASVVNIQKEIDRLNEVAKNLNESLIDLQELGKYEQYIKWPWYIWLGFIAGLIAIVMVTIMLCCMTSCCSCLKGCCSCGSCCCPWCFFPWCCCPWC</protein>

What is the function of this protein? <protein>MKTAYIAKQRQISFVKSHFSRQLEERLGLIEVQAPILSRVGDGTQDNLSGAEKAVQVKVKALPDAQFEVVHSLAKWKRQTLGQHDFSAGEGLYTHMKALRPDEDRLSPLHSVYVDQWDWERVMGDGERQFSTLKSTVEAIWAGIKATEAAVSEEFGLAPFLPDQIHFVHSQELLSRYPDLDAKGRERAIAKDLGAVFLVGIGGKLSDGHRHDVRAPDYDDWUFTDATTVDQCCQSAYGVVFQGYRHFYAPDGVAAAFGKDQXIXIAPDMQFGVLGEAAIKRYTPIDSLSAKTAFLNTVKWATGMNYPDEKNHJGWILTTRMDVSRDHRITTVDNSSLTRGSIRIGFGAKLVADGRIVHASRGAAKRPWNGPNVQTGVVINTDGRRPVQVGSAGSTTDQFOPDGOXVGVTLPLGCGISTGMTLHAIRFGRMJGVTQNVLYENQKLIANQFNSAIGKIQDSLSSTASALGKLQDVVNQNAQALNTLVKQLSSNFGAISSVLNDILSRLDKVEAEVQIDRLITGRLQSLQTYVTQQLIRAAEIRASANLAATKMSECVLGQSKRVDFCGKGYHLMSFPQSAPHGVVFLHVTYVPAQEKNFTTAPAICHDGKAHFPREGVFVSNGTHWFVTQRNFYEPQIITTDNTFVSGNCDVVIGIVNNTVYDPLQPELDSFKEELDKYFKNHTSPDVDLGDISGINASVVNIQKEIDRLNEVAKNLNESLIDLQELGKYEQYIKWPWYIWLGFIAGLIAIVMVTIMLCCMTSCCSCLKGCCSCGSCCCPWCFFPWCCCPWC</protein>
```

**预期结果 | Expected Result**:
- 蛋白质序列显示为橙色块 | Protein sequence displays as orange block
- 长序列应该被适当截断显示 | Long sequences should be appropriately truncated

### 3. 细胞组分测试 | Cell Component Testing

```
<cell>mitochondria</cell>在细胞中的作用是什么？
What is the role of <cell>mitochondria</cell> in the cell?

<cell>nucleus</cell>、<cell>ribosome</cell>和<cell>endoplasmic reticulum</cell>如何协同工作？
How do <cell>nucleus</cell>, <cell>ribosome</cell>, and <cell>endoplasmic reticulum</cell> work together?
```

**预期结果 | Expected Result**:
- 细胞组分显示为紫色块 | Cell components display as purple blocks
- 多个bio_block可以在同一消息中 | Multiple bio_blocks can exist in the same message

### 4. 混合内容测试 | Mixed Content Testing

```
在研究<cell>mitochondria</cell>时，我们发现了这个关键的DNA序列<dna>ATGCGTACGTAGC</dna>，它编码一个重要的蛋白质<protein>MRVRS</protein>。

When studying <cell>mitochondria</cell>, we found this key DNA sequence <dna>ATGCGTACGTAGC</dna>, which encodes an important protein <protein>MRVRS</protein>.
```

**预期结果 | Expected Result**:
- 所有三种类型的bio_block都应该正确显示 | All three types of bio_blocks should display correctly
- 文本和bio_block混合显示 | Mixed text and bio_block display

### 5. 复制粘贴测试 | Copy/Paste Testing

1. 从外部复制包含bio_block标签的文本 | Copy text containing bio_block tags from external source
2. 粘贴到输入框 | Paste into input box
3. 验证自动转换为bio_block | Verify auto-conversion to bio_blocks

### 6. 键盘操作测试 | Keyboard Operation Testing

1. 使用Tab键导航到bio_block | Use Tab to navigate to bio_block
2. 按Enter或Space激活 | Press Enter or Space to activate
3. 使用Backspace删除整个块 | Use Backspace to delete entire block

### 7. 响应中的Bio Block测试 | Bio Block in Response Testing

AI回复应该也能包含bio_block格式：
AI responses should also be able to contain bio_block format:

```
模拟AI回复 | Mock AI Response:
这个序列<dna>ATCGATCG</dna>是一个典型的DNA片段，对应的蛋白质可能是<protein>MIVR</protein>，主要在<cell>nucleus</cell>中表达。

This sequence <dna>ATCGATCG</dna> is a typical DNA fragment, the corresponding protein might be <protein>MIVR</protein>, mainly expressed in <cell>nucleus</cell>.
```

## 测试检查清单 | Testing Checklist

### 功能测试 | Functional Testing
- [ ] DNA块正确渲染 | DNA blocks render correctly
- [ ] 蛋白质块正确渲染 | Protein blocks render correctly  
- [ ] 细胞组分块正确渲染 | Cell component blocks render correctly
- [ ] 复制功能工作 | Copy functionality works
- [ ] 粘贴检测工作 | Paste detection works
- [ ] 整块删除工作 | Whole block deletion works

### 样式测试 | Style Testing
- [ ] DNA块为绿色 | DNA blocks are green
- [ ] 蛋白质块为橙色 | Protein blocks are orange
- [ ] 细胞块为紫色 | Cell blocks are purple
- [ ] 悬停效果正常 | Hover effects work
- [ ] 选中状态正常 | Selected state works

### 无障碍测试 | Accessibility Testing
- [ ] 键盘导航工作 | Keyboard navigation works
- [ ] ARIA标签正确 | ARIA labels are correct
- [ ] 屏幕阅读器兼容 | Screen reader compatible
- [ ] 焦点管理正确 | Focus management correct

### 国际化测试 | Internationalization Testing
- [ ] 中文界面正常 | Chinese interface works
- [ ] 英文界面正常 | English interface works
- [ ] 语言切换正常 | Language switching works
- [ ] 工具提示翻译正确 | Tooltip translations correct

## 已知问题 | Known Issues

如果发现任何问题，请在以下方面检查：
If you find any issues, please check the following:

1. **Slate.js版本兼容性** | Slate.js version compatibility
2. **TailwindCSS类名冲突** | TailwindCSS class conflicts  
3. **浏览器兼容性** | Browser compatibility
4. **移动端响应性** | Mobile responsiveness

## 性能测试 | Performance Testing

- 大量bio_block的渲染性能 | Rendering performance with many bio_blocks
- 长序列的处理 | Handling of long sequences
- 内存使用情况 | Memory usage
- 流式输出中的bio_block | Bio_blocks in streaming output
