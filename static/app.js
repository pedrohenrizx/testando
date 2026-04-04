document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('simulator-form');
    const resultsContainer = document.getElementById('results-container');
    const emptyState = document.getElementById('empty-state');
    const exportBtn = document.getElementById('export-btn');

    let growthChart = null;

    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const initialValue = parseFloat(document.getElementById('initialValue').value);
        const monthlyContribution = parseFloat(document.getElementById('monthlyContribution').value);
        const annualInterestRate = parseFloat(document.getElementById('interestRate').value);
        const periodMonths = parseInt(document.getElementById('period').value);

        if (isNaN(initialValue) || isNaN(monthlyContribution) || isNaN(annualInterestRate) || isNaN(periodMonths)) {
            alert("Por favor, preencha todos os campos com valores válidos.");
            return;
        }

        if (initialValue < 0 || monthlyContribution < 0 || annualInterestRate <= 0 || periodMonths <= 0) {
            alert("Os valores devem ser positivos.");
            return;
        }

        calculateAndRender(initialValue, monthlyContribution, annualInterestRate, periodMonths);
    });

    exportBtn.addEventListener('click', () => {
        const canvas = document.getElementById('growthChart');
        if(canvas) {
            const link = document.createElement('a');
            link.download = 'simulacao-investsim.png';
            link.href = canvas.toDataURL('image/png');
            link.click();
        }
    });

    function getChartColors() {
        const isDark = document.documentElement.classList.contains('dark');
        return {
            textColor: isDark ? '#e5e7eb' : '#374151',
            gridColor: isDark ? '#374151' : '#e5e7eb',
            investedColor: isDark ? '#60a5fa' : '#3b82f6', // blue-400 : blue-500
            interestColor: isDark ? '#34d399' : '#10b981'  // emerald-400 : emerald-500
        };
    }

    function calculateAndRender(initial, monthly, annualRate, months) {
        const monthlyRate = Math.pow(1 + (annualRate / 100), 1 / 12) - 1;

        let labels = [];
        let investedData = [];
        let totalData = [];

        let currentInvested = initial;
        let currentTotal = initial;

        labels.push(0);
        investedData.push(currentInvested);
        totalData.push(currentTotal);

        for (let m = 1; m <= months; m++) {
            currentInvested += monthly;
            currentTotal = currentTotal * (1 + monthlyRate) + monthly;

            labels.push(m);
            investedData.push(currentInvested);
            totalData.push(currentTotal);
        }

        const totalInterest = currentTotal - currentInvested;

        // Update DOM
        document.getElementById('res-invested').innerText = formatCurrency(currentInvested);
        document.getElementById('res-interest').innerText = formatCurrency(totalInterest);
        document.getElementById('res-total').innerText = formatCurrency(currentTotal);

        emptyState.classList.add('hidden');
        resultsContainer.classList.remove('hidden');

        renderChart(labels, investedData, totalData);
    }

    function renderChart(labels, investedData, totalData) {
        const ctx = document.getElementById('growthChart').getContext('2d');
        const colors = getChartColors();

        if (growthChart) {
            growthChart.destroy();
        }

        // Only show every 12th month label if there are many months, to avoid clutter
        const step = labels.length > 36 ? Math.floor(labels.length / 10) : 1;

        growthChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Valor Total',
                        data: totalData,
                        borderColor: colors.interestColor,
                        backgroundColor: colors.interestColor + '33', // 20% opacity
                        fill: true,
                        tension: 0.4,
                        borderWidth: 2,
                        pointRadius: 0,
                        pointHitRadius: 10
                    },
                    {
                        label: 'Valor Investido',
                        data: investedData,
                        borderColor: colors.investedColor,
                        backgroundColor: 'transparent',
                        fill: false,
                        tension: 0.4,
                        borderWidth: 2,
                        borderDash: [5, 5],
                        pointRadius: 0,
                        pointHitRadius: 10
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                let label = context.dataset.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed.y !== null) {
                                    label += formatCurrency(context.parsed.y);
                                }
                                return label;
                            },
                            title: function(context) {
                                return 'Mês ' + context[0].label;
                            }
                        }
                    },
                    legend: {
                        labels: {
                            color: colors.textColor
                        }
                    }
                },
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Meses',
                            color: colors.textColor
                        },
                        ticks: {
                            color: colors.textColor,
                            callback: function(val, index) {
                                return index % step === 0 ? this.getLabelForValue(val) : '';
                            }
                        },
                        grid: {
                            color: colors.gridColor,
                            drawBorder: false
                        }
                    },
                    y: {
                        title: {
                            display: false
                        },
                        ticks: {
                            color: colors.textColor,
                            callback: function(value) {
                                if (value >= 1000000) {
                                    return 'R$ ' + (value / 1000000).toFixed(1) + 'M';
                                } else if (value >= 1000) {
                                    return 'R$ ' + (value / 1000).toFixed(0) + 'k';
                                }
                                return 'R$ ' + value;
                            }
                        },
                        grid: {
                            color: colors.gridColor,
                            drawBorder: false
                        }
                    }
                }
            }
        });
    }

    function formatCurrency(value) {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
    }

    // Update chart colors on theme change
    window.addEventListener('themeChanged', () => {
        if (growthChart) {
            const colors = getChartColors();

            growthChart.data.datasets[0].borderColor = colors.interestColor;
            growthChart.data.datasets[0].backgroundColor = colors.interestColor + '33';
            growthChart.data.datasets[1].borderColor = colors.investedColor;

            growthChart.options.plugins.legend.labels.color = colors.textColor;
            growthChart.options.scales.x.title.color = colors.textColor;
            growthChart.options.scales.x.ticks.color = colors.textColor;
            growthChart.options.scales.x.grid.color = colors.gridColor;
            growthChart.options.scales.y.ticks.color = colors.textColor;
            growthChart.options.scales.y.grid.color = colors.gridColor;

            growthChart.update();
        }
    });
});