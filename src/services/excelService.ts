import type { PipeRun, ProjectInfo } from '../types';
import { STATE_DOT_PIPE_MATERIALS } from '../constants';

declare const XLSX: any; // From script tag in index.html

export const exportToExcel = (pipeRuns: PipeRun[], projectInfo: ProjectInfo, fileName: string): void => {
    try {
        const state = projectInfo.state || 'Ohio';
        const materialNameMap = new Map(
            (STATE_DOT_PIPE_MATERIALS[state] || []).map(m => [m.key, m.displayName])
        );

        const headers = [
            "ITEM#", "TC#1", "INV#1", "TC#2", "INV#2", "SIZE", "MATERIAL", "SERVICE TYPE", "LENGTH(LF)",
            "O.D.(FT)", "SLOPE(BOTTOM)", "SLOPE(TOP)", "BEDDING(BELOW)",
            "COVER(OVER)", "WORK SPACE(FT)"
        ];

        const dataForSheet = pipeRuns.map(pipe => [
            pipe.item,
            pipe.tc1,
            pipe.inv1,
            pipe.tc2,
            pipe.inv2,
            pipe.size,
            materialNameMap.get(pipe.material) || pipe.material,
            pipe.type,
            pipe.length,
            pipe.od,
            pipe.slope_bottom,
            pipe.slope_top,
            pipe.bedding_below,
            pipe.cover_over,
            pipe.workspace
        ]);

        const ws = XLSX.utils.aoa_to_sheet([headers, ...dataForSheet]);
        const wb = XLSX.utils.book_new();
        const sheetName = "PIPE BEDDING & BF";
        XLSX.utils.book_append_sheet(wb, ws, sheetName);

        const newFileName = fileName.replace(/\.(xlsx|xls)$/, '_processed.xlsx') || 'pipe_data_processed.xlsx';
        
        XLSX.writeFile(wb, newFileName);

    } catch (error) {
        console.error("Error exporting to Excel:", error);
        alert("An error occurred while exporting the data to Excel.");
    }
};
