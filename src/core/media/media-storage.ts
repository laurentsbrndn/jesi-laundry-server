/** What the browser needs to upload one image straight to Cloudinary. */
export interface UploadSignature {
  cloudName: string
  apiKey: string
  /** Unix seconds; the signature is valid for one hour after it. */
  timestamp: number
  signature: string
  folder: string
}

/** An asset as Cloudinary describes it. The server trusts this, never what the client says. */
export interface StoredResource {
  publicId: string
  /** HTTPS delivery URL. */
  url: string
  width: number
  height: number
  format: string
  bytes: number
  resourceType: string
  type: string
}

export interface MediaStorage {
  /** The folder every upload must live in; public ids start with `<folder>/`. */
  readonly folder: string
  signUpload(): UploadSignature
  /** Null when Cloudinary does not know the public id. */
  getResource(publicId: string): Promise<StoredResource | null>
  /** Deleting an asset that is already gone is not an error. */
  deleteResource(publicId: string): Promise<void>
}
