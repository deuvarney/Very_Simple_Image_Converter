"use client"
import { Layout, Button, Upload, message, UploadProps, GetProp, Image as AntdImage, Divider } from 'antd';
import { Space, Table, Row, Col } from 'antd';

const { Dragger } = Upload;
const { Header, Footer, Content } = Layout;

import { UploadOutlined, InboxOutlined, DownloadOutlined } from '@ant-design/icons';
import { useRef, useState } from 'react';
import JSZip from 'jszip';


const headerStyle: React.CSSProperties = {
  textAlign: 'center',
  color: '#fff',
  height: 64,
  paddingInline: 48,
  lineHeight: '64px',
  backgroundColor: '#4096ff',
};

const contentStyle: React.CSSProperties = {
  textAlign: 'center',
  minHeight: 120,
  lineHeight: '120px',
  color: '#fff',
  backgroundColor: '#0958d9',
  margin: '12px',
};

const footerStyle: React.CSSProperties = {
  textAlign: 'center',
  color: '#fff',
  backgroundColor: '#4096ff',
};

const layoutStyle: React.CSSProperties = {
  borderRadius: 8,
  overflow: 'hidden',
  width: 'calc(100%)',
  maxWidth: 'calc(100%)',
};

interface RawDataType {
  key?: string;
  'image/webp'?: string;
  'image/jpeg'?: string;
  'image/png'?: string;
  id: string;
  name: string;
}

interface TableRow {
  key: string;
  name: string;
  webp?: string;
  png?: string;
  jpeg?: string;
}

function dataURLToBlob(dataURL: string) {
  const parts = dataURL.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch && mimeMatch[1] || '';
  const binary = atob(parts[1]);
  const array = [];
  for (let i = 0; i < binary.length; i++) {
    array.push(binary.charCodeAt(i));
  }
  return new Blob([new Uint8Array(array)], { type: mime });
}

const SUPPORTED_OUTPUT_FORMATS = ['image/webp', 'image/jpeg', 'image/png',];

type FileType = Parameters<GetProp<UploadProps, 'beforeUpload'>>[0];

const beforeUpload = () => {
  return false; // Do not allow upload/POST requests
};

const getBase64 = (file: FileType): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });

const extensionFor = (mime: string) => (mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1]);

async function convertImage(source: string) {
  const img = new Image();
  img.src = source;
  await img.decode();

  return Object.fromEntries(SUPPORTED_OUTPUT_FORMATS.map((type) => {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    if (type === 'image/jpeg') {
      // JPEG has no transparency, so paint a white background first
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);
    return [type, canvas.toDataURL(type)];
  }));
}

function uniqueName(filename: string, taken: Set<string>) {
  const base = filename.replace(/(?!^)\.[^.]*$/, '');
  let name = base;
  for (let i = 2; taken.has(name); i++) name = `${base} (${i})`;
  taken.add(name);
  return name;
}

function LayoutComponent(props: { children: React.ReactNode }) {
  return (
    <Layout style={layoutStyle}>
      <Header style={headerStyle}><h1>Very Simple Image Converter</h1></Header>
      {props.children}
      <Footer style={footerStyle}>Random Footer</Footer>
    </Layout>
  );
}

function TableComponent(props: { data: RawDataType[], deleteImageGroup: (id: string) => void }) {


  const downloadImage = (format: string, imageName: string, value: string) => {
    const link = document.createElement('a');
    link.download = `${imageName}.${format}`;
    link.href = value;
    link.click();
  };


  async function createZipFile(imageDataURLs: string[], imageName: string): Promise<Blob> {
    const zip = new JSZip();

    for (const dataURL of imageDataURLs) {
      const blob = dataURLToBlob(dataURL);
      const format = extensionFor(blob.type)
      const filename = `${imageName}.${format}`;
      zip.file(filename, blob);
    }

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    return zipBlob;
  }

  function downloadZipFile(zipBlob: Blob, imageName: string) {
    const url = URL.createObjectURL(zipBlob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${imageName}.zip`);
    // document.body.appendChild(link); // TODO: Test if this is needed
    link.click();
    // document.body.removeChild(link);  // TODO: Test if this is needed
    URL.revokeObjectURL(url);
  }

  const downloadAllImages = async (name: string) => {
    const imageGroup = props.data.find((obj) => obj.name === name);
    const dataURLs = Object.entries(imageGroup ?? {})
      .filter(([key]) => key.startsWith('image/'))
      .map(([, dataURL]) => dataURL as string);
    const zipBlob = await createZipFile(dataURLs, name);
    downloadZipFile(zipBlob, name);
  }

  function RenderImageTableCell(props: { imageUrl: string, format: string, name: string }) {
    const { imageUrl, format, name } = props
    return (
      <>
        <AntdImage width={200} src={imageUrl} alt="avatar" />
        <Button style={{ width: '100%' }} type="primary" onClick={() => downloadImage(format, name, imageUrl)} icon={<DownloadOutlined />}>Click to Download</Button>
      </>
    );
  }

  type TableColumn = {
    title: string;
    dataIndex?: string;
    key: string;
    render?: (imageUrl: string, record: TableRow) => React.ReactNode;
  };

  const columns: TableColumn[] = [
    {
      title: 'Image Name',
      dataIndex: 'name',
      key: 'name',
      render: (_text, record) => record.name,
    },
    {
      title: 'WEBP',
      dataIndex: 'webp',
      key: 'webp',
      render: (imageUrl, record) => (
        <RenderImageTableCell imageUrl={imageUrl} format="webp" name={record.name} />
      )
    },
    {
      title: 'PNG',
      dataIndex: 'png',
      key: 'png',
      render: (imageUrl, record) => (
        <RenderImageTableCell imageUrl={imageUrl} format="png" name={record.name} />
      )
    },
    {
      title: 'JPEG',
      dataIndex: 'jpeg',
      key: 'jpeg',
      render: (imageUrl, record) => (
        <RenderImageTableCell imageUrl={imageUrl} format="jpg" name={record.name} />
      )
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <a onClick={() => downloadAllImages(record.name)}>Download All Images</a>
          <a onClick={() => props.deleteImageGroup(record.key)}>Delete</a>
        </Space>
      ),
    },
  ];


  const data = props.data.map((dataObj) => ({
    // TODO: Clean this up!
    key: dataObj.id,
    name: dataObj.name,
    webp: dataObj['image/webp'],
    png: dataObj['image/png'],
    jpeg: dataObj['image/jpeg'],
  })) || [];// Compose to datat that can be used with the table


  return (
    <Table columns={columns} dataSource={data} style={{ overflow: 'scroll' }} />
  )
}


interface InputImageData {
  id: string;
  name: string;
  image: string;
}

function ContentComponent() {

  const [imageInputs, setImageInputs] = useState<InputImageData[]>([]);
  const [imageOutputs, setImageOutputs] = useState<RawDataType[]>([]);


  const takenNames = useRef(new Set<string>());

  const props: UploadProps = {
    name: 'file',
    action: '', // Empty string to prevent uploading to a server
    accept: SUPPORTED_OUTPUT_FORMATS.join(', '),
    multiple: true,

    beforeUpload,
    async onChange(info) {
      const file = info.fileList.find((fileItem) => fileItem.uid === info.file.uid);
      const isSupportedImage = !!file?.type && SUPPORTED_OUTPUT_FORMATS.includes(file.type);
      if (!isSupportedImage) {
        message.error('You can only upload JPG/PNG/WEBP file!: ' + file?.name);
        return false;
      }
      const imgDataUrl = await getBase64(file.originFileObj as FileType);
      const id = file.uid;
      const name = uniqueName(file.name, takenNames.current);
      try {
        const converted = await convertImage(imgDataUrl);
        setImageInputs((oldImageInputs) => [...oldImageInputs, { id, name, image: imgDataUrl }]);
        setImageOutputs((oldImageOutputs) => [...oldImageOutputs, { id, name, ...converted }]);
      } catch {
        takenNames.current.delete(name);
        message.error('Could not read this image: ' + file.name);
      }
    },
    showUploadList: false,
  };

  function deleteImageGroup(id: string) {
    const removed = imageOutputs.find((image) => image.id === id);
    if (removed) takenNames.current.delete(removed.name);
    setImageOutputs((oldImageOutputs) => oldImageOutputs.filter((image) => image.id !== id));
    setImageInputs((oldImageInputs) => oldImageInputs.filter((input) => input.id !== id));
  }

  return (
    <Content style={contentStyle}>
      <Row>
        <Col xs={24} sm={24} md={12}>
          <h2>Upload your image here</h2>
          <Upload {...props}>
            <Button shape="round" icon={<UploadOutlined />}>Click to Upload</Button>
          </Upload>
        </Col>
        <Col xs={24} sm={24} md={12}>
          <Dragger {...props}>
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">Click or drag file to this area to upload</p>
            <p className="ant-upload-hint">
              Support for a single or bulk image upload.
            </p>
          </Dragger>
        </Col>
      </Row>

      {imageInputs.length ?
        <>
          <div style={{ margin: '32px', backgroundColor: 'rgba(0, 0, 0, 0.1)' }}>
            <Divider />
            <AntdImage.PreviewGroup>
              {imageInputs.map((imageData) => (
                <AntdImage
                  key={imageData.id}
                  style={{ maxWidth: '120px', maxHeight: '120px', margin: '24px', borderRadius: '8px' }}
                  src={imageData.image}
                  alt="avatar"
                  preview={{
                    src: imageData.image,
                  }}
                />
              ))}

            </AntdImage.PreviewGroup>
          </div>
        </> : null}


      {
        !!imageOutputs.length && (
          <>
            <TableComponent data={imageOutputs} deleteImageGroup={deleteImageGroup} />
          </>
        )
      }

    </Content>
  );
}

function Home() {
  return (
    <LayoutComponent>
      <ContentComponent />
    </LayoutComponent>
  )
}



export default Home;