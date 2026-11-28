import PDFDocument from 'pdfkit';

export class PdfReportBuilder {
  /**
   * Generates a PDF report buffer from project audit data
   */
  static generate(data = {}) {
    return new Promise((resolve, reject) => {
      try {
        const { project, analysis, assessment, benchmark } = data;
        const doc = new PDFDocument({ margin: 40, size: 'A4' });

        const buffers = [];
        doc.on('data', (chunk) => buffers.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(buffers)));
        doc.on('error', (err) => reject(err));

        // Colors
        const primaryColor = '#0F172A'; // Slate 900
        const accentColor = '#2563EB';  // Blue 600
        const textColor = '#334155';    // Slate 700
        const lightBg = '#F8FAFC';

        // 1. Header Banner
        doc.rect(40, 40, 515, 60).fill(primaryColor);
        doc.fillColor('#FFFFFF').fontSize(20).font('Helvetica-Bold').text('DBFreedom Audit Report', 55, 55);
        doc.fillColor('#94A3B8').fontSize(10).font('Helvetica').text('Database Vendor Lock-In & Migration Complexity Analysis', 55, 80);

        // 2. Project Metadata Table
        doc.moveDown(3);
        const startY = 120;
        doc.rect(40, startY, 515, 65).fill(lightBg).stroke('#E2E8F0');
        doc.fillColor(primaryColor).fontSize(11).font('Helvetica-Bold');
        doc.text(`Project: ${project?.name || 'Audit Project'}`, 55, startY + 12);
        doc.font('Helvetica').fontSize(9).fillColor(textColor);
        doc.text(`Source DBMS: ${(project?.sourceDatabase || 'mysql').toUpperCase()}`, 55, startY + 30);
        doc.text(`Target DBMS: ${(project?.targetDatabase || 'postgresql').toUpperCase()}`, 200, startY + 30);
        doc.text(`Date: ${new Date().toLocaleDateString()}`, 380, startY + 30);
        doc.text(`Status: Completed Analysis`, 55, startY + 45);

        // 3. Migration Assessment Section
        doc.moveDown(4.5);
        doc.fillColor(primaryColor).fontSize(14).font('Helvetica-Bold').text('1. Migration Complexity Assessment');
        doc.moveDown(0.5);

        if (assessment) {
          const score = assessment.score || 0;
          const category = assessment.category || 'Low';
          const effortMin = assessment.estimatedEffort?.personDaysMin || 0;
          const effortMax = assessment.estimatedEffort?.personDaysMax || 0;
          const hoursMin = assessment.estimatedEffort?.hoursMin || 0;
          const hoursMax = assessment.estimatedEffort?.hoursMax || 0;

          doc.fontSize(10).font('Helvetica').fillColor(textColor);
          doc.text(`Overall Complexity Score: `, { continued: true }).font('Helvetica-Bold').text(`${score} / 100 (${category} Complexity)`);
          doc.font('Helvetica').text(`Estimated Effort: `, { continued: true }).font('Helvetica-Bold').text(`${effortMin} - ${effortMax} Person-Days (${hoursMin} - ${hoursMax} engineering hours)`);
          doc.font('Helvetica').text(`Confidence Level: ${assessment.estimatedEffort?.confidenceLevel || 'Preliminary'}`);
          doc.moveDown(0.5);

          doc.font('Helvetica-Bold').text('Contributing Factor Breakdown:');
          doc.font('Helvetica').fontSize(9);
          for (const factor of (assessment.contributingFactors || []).slice(0, 4)) {
            doc.text(` • ${factor.name}: ${factor.details} [Impact: ${factor.impact}]`);
          }
        } else {
          doc.fontSize(9).font('Helvetica').text('No migration effort assessment generated for this project yet.');
        }

        // 4. Benchmark Performance Summary
        doc.moveDown(1.5);
        doc.fillColor(primaryColor).fontSize(14).font('Helvetica-Bold').text('2. Benchmark Performance Comparison');
        doc.moveDown(0.5);

        if (benchmark) {
          doc.fontSize(9).font('Helvetica').fillColor(textColor);
          const isDemo = benchmark.isDemo;
          if (isDemo) {
            doc.fillColor('#DC2626').font('Helvetica-Bold').text('[!] NOTE: Benchmark results were generated in SIMULATED DEMO MODE for planning.');
            doc.fillColor(textColor).font('Helvetica');
          }
          doc.text(`Target Tested: ${(benchmark.databaseType || 'postgresql').toUpperCase()}`);
          doc.text(`Average Latency: ${benchmark.results?.latencyAvgMs} ms  |  P95 Latency: ${benchmark.results?.latencyP95Ms} ms`);
          doc.text(`Throughput: ${benchmark.results?.throughputQps} QPS  |  Success Rate: ${benchmark.results?.successRate}%`);
        } else {
          doc.fontSize(9).font('Helvetica').fillColor(textColor).text('No benchmark run recorded for this project.');
        }

        // 5. Lock-in Findings Section
        doc.moveDown(1.5);
        doc.fillColor(primaryColor).fontSize(14).font('Helvetica-Bold').text('3. Lock-in Findings & Compatibility Risks');
        doc.moveDown(0.5);

        const findings = analysis?.findings || [];
        if (findings.length === 0) {
          doc.fontSize(10).font('Helvetica').fillColor('#16A34A').text('Clean SQL: No vendor-specific lock-in constructs were identified.');
        } else {
          doc.fontSize(9).font('Helvetica').fillColor(textColor);
          doc.text(`Total findings detected: ${findings.length}`);
          doc.moveDown(0.5);

          // Render top 12 findings
          const displayFindings = findings.slice(0, 12);
          for (const [idx, f] of displayFindings.entries()) {
            if (doc.y > 700) doc.addPage();

            doc.font('Helvetica-Bold').fillColor(primaryColor).text(`${idx + 1}. [${f.severity.toUpperCase()}] ${f.title} (Line ${f.lineNumber})`);
            doc.font('Helvetica').fillColor(textColor).text(`   Construct: ${f.matchedSnippet}`);
            doc.text(`   Risk: ${f.targetRisk}`);
            if (f.suggestedAlternative) {
              doc.text(`   Alternative: ${f.suggestedAlternative}`);
            }
            doc.moveDown(0.3);
          }
          if (findings.length > 12) {
            doc.font('Helvetica-Oblique').text(`... and ${findings.length - 12} more findings in the full project export.`);
          }
        }

        // 6. Methodology & Limitations Footer
        doc.moveDown(1.5);
        if (doc.y > 680) doc.addPage();
        doc.rect(40, doc.y, 515, 60).fill('#FEF2F2').stroke('#FCA5A5');
        const boxY = doc.y;
        doc.fillColor('#991B1B').fontSize(9).font('Helvetica-Bold').text('Methodology & Planning Assumptions', 55, boxY + 10);
        doc.font('Helvetica').fontSize(8).fillColor('#7F1D1D');
        doc.text('This assessment is generated by rule-based static syntax heuristics. Effort estimates are preliminary planning aids and do not constitute guaranteed timelines or SLAs. Network latency, data volume ETL, and ORM layer refactoring must be evaluated in staging.', 55, boxY + 24, { width: 485 });

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}
