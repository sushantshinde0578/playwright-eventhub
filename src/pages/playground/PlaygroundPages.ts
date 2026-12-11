import type { Download, Page } from '@playwright/test';
import { env } from '@/config/env';
import { escapeRegExp } from '@/utils/format';
import { step } from '@/utils/step';

/**
 * EventHub has no file upload/download or iframe, so these browser-capability
 * examples target a stable public playground (PLAYGROUND_URL, default
 * the-internet.herokuapp.com). The same page-object rules apply.
 */
abstract class PlaygroundPage {
  constructor(readonly page: Page) {}

  protected async navigate(path: string): Promise<void> {
    await this.page.goto(new URL(path, env.PLAYGROUND_URL).toString());
  }
}

export class FileUploadPage extends PlaygroundPage {
  readonly heading = this.page.getByRole('heading', { name: 'File Uploader' });
  readonly chooseFileButton = this.page.getByRole('button', { name: 'Choose File' });
  readonly uploadButton = this.page.getByRole('button', { name: 'Upload' });
  readonly successHeading = this.page.getByRole('heading', { name: 'File Uploaded!' });

  uploadedFile(fileName: string) {
    return this.page.getByText(fileName, { exact: true });
  }

  async open(): Promise<void> {
    await this.navigate('/upload');
  }

  /** `files` may be a path on disk or an in-memory buffer payload. */
  @step('upload a file')
  async upload(files: string | { name: string; mimeType: string; buffer: Buffer }): Promise<void> {
    // The visible "Choose File" control is the native <input type=file>; setInputFiles
    // avoids the OS dialog entirely.
    await this.chooseFileButton.setInputFiles(files);
    await this.uploadButton.click();
  }
}

export class FileDownloadPage extends PlaygroundPage {
  readonly heading = this.page.getByRole('heading', { name: 'File Downloader' });

  fileLink(fileName: string) {
    return this.page.getByRole('link', { name: new RegExp(`^${escapeRegExp(fileName)}$`) });
  }

  async open(): Promise<void> {
    await this.navigate('/download');
  }

  @step('download {0}')
  async download(fileName: string): Promise<Download> {
    const downloadStarted = this.page.waitForEvent('download');
    await this.fileLink(fileName).click();
    return downloadStarted;
  }
}

export class IframePage extends PlaygroundPage {
  readonly heading = this.page.getByRole('heading', { name: /An iFrame containing/ });
  readonly editorToolbar = this.page.getByRole('menubar');
  /** Content of the TinyMCE editor, which lives inside an iframe. */
  readonly editor = this.page.getByTitle('Rich Text Area').contentFrame();
  readonly editorBody = this.editor.getByRole('paragraph');

  async open(): Promise<void> {
    await this.navigate('/iframe');
  }
}
