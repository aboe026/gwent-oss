import type { Configuration } from 'webpack'
import CopyWebpackPlugin from 'copy-webpack-plugin'
import { fileURLToPath } from 'node:url'
import HtmlWebpackPlugin from 'html-webpack-plugin'
import path from 'node:path'
import MiniCssExtractPlugin from 'mini-css-extract-plugin'
import WebpackShellPluginNext from 'webpack-shell-plugin-next'

import { NODE_ENV } from '@gwent-oss/env'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default (env: any, argv: any) => {
  const isProduction = argv.mode === NODE_ENV.Prod
  const config: Configuration = {
    stats: 'errors-only',
    mode: isProduction ? 'production' : 'development',
    entry: './src/index.tsx',
    output: {
      path: path.join(__dirname, 'build'),
    },
    module: {
      rules: [
        {
          test: /\.(ts|tsx)$/,
          exclude: /node_modules/,
          resolve: {
            extensions: ['.ts', '.tsx', '.js', '.json'],
          },
          use: {
            loader: 'ts-loader',
            options: {
              projectReferences: true,
              compilerOptions: {
                jsx: isProduction ? 'react-jsx' : 'react-jsxdev',
              },
            },
          },
        },
        {
          test: /\.css$/,
          use: [MiniCssExtractPlugin.loader, 'css-loader'],
        },
      ],
    },
    devtool: isProduction ? undefined : 'source-map',
    plugins: [
      new HtmlWebpackPlugin({
        template: 'src/index.html',
      }),
      new MiniCssExtractPlugin(),
      new CopyWebpackPlugin({
        patterns: [{ from: 'libs/env/build/src' }],
      }),
      new WebpackShellPluginNext({
        logging: false,
        onBuildEnd: {
          scripts: ['yarn g:rimraf build/src'],
          blocking: false,
          parallel: true,
        },
        onDoneWatch: {
          scripts: ['yarn g:rimraf build/src'],
          blocking: false,
          parallel: true,
        },
      }),
    ],
  }
  return config
}
