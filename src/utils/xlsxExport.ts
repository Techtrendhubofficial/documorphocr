export function exportToXLSX(data: WorksheetData, filename = "worksheet.xlsx") {
  const wb = XLSX.utils.book_new();

  // 检查是否包含多页 sheets 数据（如 27 页的 OCR 结果）
  if (data.sheets && data.sheets.length > 0) {
    // 循环遍历每一页，为每一页在 Excel 中创建一个独立的 Tab 标签
    data.sheets.forEach((sheet, index) => {
      const sheetData: string[][] = [];
      if (sheet.headers && sheet.headers.length > 0) {
        sheetData.push(sheet.headers);
      }
      if (sheet.rows && sheet.rows.length > 0) {
        sheetData.push(...sheet.rows);
      }

      const ws = XLSX.utils.aoa_to_sheet(sheetData);

      // 设置列宽
      const colWidths = sheetData[0]?.map((_, colIdx) => {
        let maxLen = 14;
        sheetData.forEach((row) => {
          const cellVal = String(row[colIdx] || "");
          const len = cellVal.length;
          if (len > maxLen) {
            maxLen = Math.min(len + 4, 60);
          }
        });
        return { wch: Math.max(maxLen, 16) };
      });

      if (colWidths) {
        ws["!cols"] = colWidths;
      }

      ws["!freeze"] = {
        xSplit: 0,
        ySplit: 1,
        topLeftCell: "A2",
        activePane: "bottomLeft",
        state: "frozen",
      };

      // 确定每个 Tab 的名称（如果没命名则自动命名为 Page 1, Page 2...）
      const sheetName = sheet.sheetName || `Page ${index + 1}`;
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    });
  } else {
    // 降级兼容：如果没有多页，则按单页默认导出
    const sheetData: string[][] = [];
    if (data.headers && data.headers.length > 0) {
      sheetData.push(data.headers);
    }
    if (data.rows && data.rows.length > 0) {
      sheetData.push(...data.rows);
    }

    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    
    const colWidths = sheetData[0]?.map((_, colIdx) => {
      let maxLen = 14;
      sheetData.forEach((row) => {
        const cellVal = String(row[colIdx] || "");
        const len = cellVal.length;
        if (len > maxLen) {
          maxLen = Math.min(len + 4, 60);
        }
      });
      return { wch: Math.max(maxLen, 16) };
    });

    if (colWidths) {
      ws["!cols"] = colWidths;
    }

    ws["!freeze"] = {
      xSplit: 0,
      ySplit: 1,
      topLeftCell: "A2",
      activePane: "bottomLeft",
      state: "frozen",
    };

    XLSX.utils.book_append_sheet(wb, ws, data.sheetName || "Sheet1");
  }

  // 最终写入并下载包含全部 27 页的多标签 Excel 文件
  XLSX.writeFile(wb, filename);
}
