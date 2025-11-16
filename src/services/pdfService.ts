import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { MaterialTakeoffResult, CostEstimate, UnitCosts } from '../types';

// Helper to format currency
const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
};

const addHeaderAndFooter = (doc: jsPDF, title: string, fileName: string) => {
    const pageCount = (doc as any).internal.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(title, 14, 20);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Project File: ${fileName || 'N/A'}`, 14, 26);
    doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - 14, 20, { align: 'right' });

    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, doc.internal.pageSize.getHeight() - 10, { align: 'right' });
    }
};

export const exportMaterialsToPdf = (results: MaterialTakeoffResult, fileName: string) => {
    const doc = new jsPDF();
    const { pipeTotal, structureTotal, byPipeType } = results;
    const total = {
        excavation: pipeTotal.excavation + structureTotal.excavation,
        bedding: pipeTotal.bedding + structureTotal.bedding,
        backfill: pipeTotal.backfill + pipeTotal.premiumBackfill + structureTotal.backfill,
        spoils: pipeTotal.spoils + structureTotal.spoils,
    };


    // Summary Table
    autoTable(doc, {
        startY: 35,
        head: [['Material', 'Total Volume (CY)']],
        body: [
            ['Total Excavation', total.excavation.toFixed(2)],
            ['Total Bedding', total.bedding.toFixed(2)],
            ['Total Backfill', total.backfill.toFixed(2)],
            ['Total Spoils (Disposal)', total.spoils.toFixed(2)],
        ],
        theme: 'striped',
        headStyles: { fillColor: [22, 160, 133] }, // A greenish color
    });
    
    // Breakdown Table
    const breakdownBody = Object.entries(byPipeType).map(([type, volumes]) => [
        type,
        volumes.excavation.toFixed(2),
        volumes.bedding.toFixed(2),
        (volumes.backfill + volumes.premiumBackfill).toFixed(2),
        volumes.spoils.toFixed(2),
    ]);

    autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 15,
        head: [['Pipe Type', 'Excavation (CY)', 'Bedding (CY)', 'Backfill (CY)', 'Spoils (CY)']],
        body: breakdownBody,
        theme: 'grid',
        headStyles: { fillColor: [44, 62, 80] }, // A dark blue/grey
    });

    addHeaderAndFooter(doc, 'Materials Takeoff Report', fileName);
    doc.save(`Materials_Takeoff_${fileName.replace(/\..+$/, '')}.pdf`);
};


export const exportCostingToPdf = (estimate: CostEstimate, unitCosts: UnitCosts, fileName:string) => {
    const doc = new jsPDF();

    // Summary Cards
    autoTable(doc, {
        startY: 35,
        body: [
            [{ content: 'Total Material Cost', styles: { fontStyle: 'bold' } }, formatCurrency(estimate.totalMaterialCost)],
            [{ content: 'Total Labor Cost', styles: { fontStyle: 'bold' } }, formatCurrency(estimate.totalLaborCost)],
            [{ content: 'Total Estimated Cost', styles: { fontStyle: 'bold', fillColor: [39, 174, 96], textColor: 255 } }, { content: formatCurrency(estimate.totalCost), styles: { fontStyle: 'bold', fillColor: [39, 174, 96], textColor: 255 } }],
        ],
        theme: 'grid',
    });

    // Breakdown Table
    autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 15,
        head: [['Cost Item', 'Total Cost']],
        body: [
            ['Excavation', formatCurrency(estimate.costBreakdown.excavation)],
            ['Bedding', formatCurrency(estimate.costBreakdown.bedding)],
            ['Backfill', formatCurrency(estimate.costBreakdown.backfill)],
            ['Spoil Disposal', formatCurrency(estimate.costBreakdown.spoilDisposal)],
            ['Pipe Installation Labor', formatCurrency(estimate.costBreakdown.pipeLabor)],
        ],
        theme: 'striped',
        headStyles: { fillColor: [44, 62, 80] },
    });

    // Unit Costs Table
    autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 15,
        head: [['Unit Costs Used', 'Value']],
        body: [
            ['Excavation per CY', formatCurrency(unitCosts.excavationPerCY)],
            ['Bedding per CY', formatCurrency(unitCosts.beddingPerCY)],
            ['Backfill per CY', formatCurrency(unitCosts.backfillPerCY)],
            ['Spoil Disposal per CY', formatCurrency(unitCosts.spoilDisposalPerCY)],
            ['Pipe Labor per LF', formatCurrency(unitCosts.pipeLaborPerLF)],
        ],
        theme: 'grid',
        headStyles: { fillColor: [142, 68, 173] }, // A purplish color
    });

    addHeaderAndFooter(doc, 'Cost Estimation Report', fileName);
    doc.save(`Cost_Estimate_${fileName.replace(/\..+$/, '')}.pdf`);
};
