const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

const browser = process.env.BROWSER || 'chrome';

module.exports = {
  entry: {
    popup: './src/popup/popup.js',
    'service-worker': './src/background/service-worker.js',
  },
  output: {
    path: path.resolve(__dirname, `dist/${browser}`),
    filename: '[name].js',
    clean: true,
  },
  module: {
    rules: [
      {
        test: /\.css$/,
        use: [MiniCssExtractPlugin.loader, 'css-loader'],
      },
    ],
  },
  plugins: [
    new MiniCssExtractPlugin({
      filename: '[name].css',
    }),
    new CopyPlugin({
      patterns: [
        {
          from: `src/manifest/${browser}.json`,
          to: 'manifest.json',
        },
        {
          from: 'src/popup/popup.html',
          to: 'popup.html',
        },
        {
          from: 'assets/icons',
          to: 'icons',
        },
      ],
    }),
  ],
  resolve: {
    extensions: ['.js'],
  },
  optimization: {
    minimize: true,
  },
};
