/**
 * AuraStudy - Dynamic Dashboard Analytics Charts
 */

class DashboardCharts {
    constructor() {
        this.focusChart = null;
        this.gradeChart = null;
        this.isDark = document.documentElement.getAttribute('data-theme') === 'dark';

        this.initCharts();
        this.observeThemeChanges();
    }

    getThemeColors() {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        return {
            grid: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
            text: isDark ? 'hsl(225, 20%, 70%)' : 'hsl(225, 14%, 45%)',
            primary: '#7238ff',
            secondary: '#a855f7',
            accent: '#06b6d4',
            bg: isDark ? '#1e293b' : '#ffffff'
        };
    }

    initCharts() {
        const colors = this.getThemeColors();

        // 1. Focus Hours Chart (Bar Chart)
        const ctxFocus = document.getElementById('focusAnalyticsChart').getContext('2d');
        this.focusChart = new Chart(ctxFocus, {
            type: 'bar',
            data: {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                datasets: [{
                    label: 'Study Hours',
                    data: [3.5, 4.2, 2.8, 5.0, 3.0, 4.8, 1.2],
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                    borderWidth: 1,
                    borderRadius: 8,
                    borderSkipped: false,
                    maxBarThickness: 32
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: colors.bg,
                        titleColor: colors.primary,
                        bodyColor: colors.text,
                        borderColor: 'rgba(114, 56, 255, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        displayColors: false,
                        cornerRadius: 8
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: colors.text, font: { family: 'Inter' } }
                    },
                    y: {
                        grid: { color: colors.grid },
                        ticks: { color: colors.text, font: { family: 'Inter' } },
                        border: { dash: [4, 4] }
                    }
                }
            }
        });

        // 2. Grades Trend Chart (Line Chart)
        const ctxGrade = document.getElementById('gradeTrendChart').getContext('2d');
        
        // Gradient fill for line chart
        const lineGrad = ctxGrade.createLinearGradient(0, 0, 0, 300);
        lineGrad.addColorStop(0, 'rgba(168, 85, 247, 0.3)');
        lineGrad.addColorStop(1, 'rgba(168, 85, 247, 0.0)');

        this.gradeChart = new Chart(ctxGrade, {
            type: 'line',
            data: {
                labels: ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Current (Mid)'],
                datasets: [{
                    label: 'Cumulative GPA',
                    data: [3.62, 3.70, 3.68, 3.82, 3.85],
                    borderColor: colors.secondary,
                    borderWidth: 3,
                    pointBackgroundColor: colors.secondary,
                    pointBorderColor: colors.bg,
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    tension: 0.4,
                    fill: true,
                    backgroundColor: lineGrad
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: colors.bg,
                        titleColor: colors.secondary,
                        bodyColor: colors.text,
                        borderColor: 'rgba(168, 85, 247, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        displayColors: false,
                        cornerRadius: 8
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: colors.text, font: { family: 'Inter' } }
                    },
                    y: {
                        min: 3.0,
                        max: 4.0,
                        grid: { color: colors.grid },
                        ticks: { color: colors.text, font: { family: 'Inter' } },
                        border: { dash: [4, 4] }
                    }
                }
            }
        });
    }

    updateChartsTheme() {
        const colors = this.getThemeColors();

        // Update Focus Chart Options
        this.focusChart.options.scales.x.ticks.color = colors.text;
        this.focusChart.options.scales.y.ticks.color = colors.text;
        this.focusChart.options.scales.y.grid.color = colors.grid;
        this.focusChart.options.plugins.tooltip.backgroundColor = colors.bg;
        this.focusChart.options.plugins.tooltip.bodyColor = colors.text;

        // Update Grade Chart Options
        this.gradeChart.options.scales.x.ticks.color = colors.text;
        this.gradeChart.options.scales.y.ticks.color = colors.text;
        this.gradeChart.options.scales.y.grid.color = colors.grid;
        this.gradeChart.options.plugins.tooltip.backgroundColor = colors.bg;
        this.gradeChart.options.plugins.tooltip.bodyColor = colors.text;
        
        // Refresh points border colors
        this.gradeChart.data.datasets[0].pointBorderColor = colors.bg;

        this.focusChart.update();
        this.gradeChart.update();
    }

    observeThemeChanges() {
        // Observe html tag class/attribute changes to trigger theme refresh
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'data-theme') {
                    this.updateChartsTheme();
                }
            });
        });
        observer.observe(document.documentElement, { attributes: true });
    }

    updateGradeDataset(gpaHistory) {
        if (this.gradeChart && gpaHistory && gpaHistory.length > 0) {
            this.gradeChart.data.datasets[0].data = gpaHistory;
            this.gradeChart.update();
        }
    }
}

// Initialise Charts on window load
window.addEventListener('DOMContentLoaded', () => {
    window.dashboardCharts = new DashboardCharts();
});
