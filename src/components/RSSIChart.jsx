import ReactECharts from "echarts-for-react";

export default function RSSIChart({ data }) {
  const option = {
    title: {
      text: "RSSI Signal Chart"
    },
    xAxis: {
      type: "category",
      data: data.map((d) => d.tag)
    },
    yAxis: {
      type: "value"
    },
    series: [
      {
        type: "bar",
        data: data.map((d) => d.rssi)
      }
    ]
  };

  return <ReactECharts option={option} style={{ height: 300 }} />;
}